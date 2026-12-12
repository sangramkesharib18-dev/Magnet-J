//+------------------------------------------------------------------+
//| MagnetJournalBridge.mq5 - Read-Only MT5 Position & History Sync  |
//| Attach to any chart. Enable WebRequest for your Magnet URL.      |
//+------------------------------------------------------------------+
#property copyright "Magnet Journal"
#property version   "1.00"
#property strict

input string InpApiBaseUrl   = "http://localhost:3000"; // Magnet Journal Server URL
input string InpBridgeToken  = "";                      // Per-Account Bridge Token (mt5_...)
input int    InpPollSeconds  = 2;                       // Live positions sync interval (sec)
input int    InpHistoryDays  = 90;                      // Historical sync lookback (days)

datetime g_lastHistorySync = 0;

int OnInit()
{
   if(StringLen(InpBridgeToken) < 10)
   {
      Alert("MagnetJournalBridge: Please provide your Bridge Token in EA Inputs.");
      return(INIT_PARAMETERS_INCORRECT);
   }
   EventSetTimer(MathMax(1, InpPollSeconds));
   SyncHistoricalDeals();
   SyncOpenPositions();
   return(INIT_SUCCEEDED);
}

void OnDeinit(const int reason)
{
   EventKillTimer();
}

void OnTimer()
{
   SyncOpenPositions();
   if(TimeCurrent() - g_lastHistorySync >= 30)
   {
      SyncHistoricalDeals();
   }
}

string FormatIsoUtc(datetime ts)
{
   MqlDateTime dt;
   TimeToStruct(ts, dt);
   return StringFormat("%04d-%02d-%02dT%02d:%02d:%02dZ",
                       dt.year, dt.mon, dt.day, dt.hour, dt.min, dt.sec);
}

string BuildAccountStatsJson()
{
   return StringFormat(
      "{\"balance\":%.2f,\"equity\":%.2f,\"margin\":%.2f,\"freeMargin\":%.2f,\"marginLevel\":%.2f,\"leverage\":%d,\"currency\":\"%s\"}",
      AccountInfoDouble(ACCOUNT_BALANCE),
      AccountInfoDouble(ACCOUNT_EQUITY),
      AccountInfoDouble(ACCOUNT_MARGIN),
      AccountInfoDouble(ACCOUNT_MARGIN_FREE),
      AccountInfoDouble(ACCOUNT_MARGIN_LEVEL),
      (int)AccountInfoInteger(ACCOUNT_LEVERAGE),
      AccountInfoString(ACCOUNT_CURRENCY)
   );
}

void PostJson(const string endpoint, const string jsonBody)
{
   char post[];
   char result[];
   string resultHeaders;
   StringToCharArray(jsonBody, post, 0, StringLen(jsonBody));
   string headers = "Content-Type: application/json\r\nX-Bridge-Token: " + InpBridgeToken + "\r\n";
   ResetLastError();
   int status = WebRequest("POST", InpApiBaseUrl + endpoint, headers, 5000, post, result, resultHeaders);
   if(status < 200 || status >= 300)
   {
      PrintFormat("MagnetJournalBridge POST %s failed (HTTP %d, Err %d)", endpoint, status, GetLastError());
   }
}

void SyncOpenPositions()
{
   string items = "";
   int total = PositionsTotal();
   for(int i = 0; i < total; i++)
   {
      ulong ticket = PositionGetTicket(i);
      if(ticket == 0) continue;
      if(StringLen(items) > 0) items += ",";
      string side = (PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_SELL) ? "SELL" : "BUY";
      items += StringFormat(
         "{\"externalTicket\":\"%I64u\",\"symbol\":\"%s\",\"side\":\"%s\",\"volume\":%.2f,\"entryPrice\":%.5f,\"currentPrice\":%.5f,\"stopLoss\":%.5f,\"takeProfit\":%.5f,\"floatingProfit\":%.2f,\"swap\":%.2f,\"commission\":0,\"openTime\":\"%s\"}",
         ticket,
         PositionGetString(POSITION_SYMBOL),
         side,
         PositionGetDouble(POSITION_VOLUME),
         PositionGetDouble(POSITION_PRICE_OPEN),
         PositionGetDouble(POSITION_PRICE_CURRENT),
         PositionGetDouble(POSITION_SL),
         PositionGetDouble(POSITION_TP),
         PositionGetDouble(POSITION_PROFIT),
         PositionGetDouble(POSITION_SWAP),
         FormatIsoUtc((datetime)PositionGetInteger(POSITION_TIME))
      );
   }

   string payload = "{\"positions\":[" + items + "],\"accountStats\":" + BuildAccountStatsJson() + "}";
   PostJson("/api/mt5/bridge/positions", payload);
}

void SyncHistoricalDeals()
{
   datetime toTime = TimeCurrent() + 86400;
   datetime fromTime = TimeCurrent() - (InpHistoryDays * 86400);
   if(!HistorySelect(fromTime, toTime)) return;

   string tradesJson = "";
   int total = HistoryDealsTotal();
   for(int i = 0; i < total; i++)
   {
      ulong dealTicket = HistoryDealsGetTicket(i);
      if(dealTicket == 0) continue;
      long entryType = HistoryDealGetInteger(dealTicket, DEAL_ENTRY);
      if(entryType != DEAL_ENTRY_OUT && entryType != DEAL_ENTRY_OUT_BY) continue;

      long dealType = HistoryDealGetInteger(dealTicket, DEAL_TYPE);
      if(dealType != DEAL_TYPE_BUY && dealType != DEAL_TYPE_SELL) continue;

      string side = (dealType == DEAL_TYPE_SELL) ? "BUY" : "SELL"; // Exit deal is opposite of position side
      long posId = HistoryDealGetInteger(dealTicket, DEAL_POSITION_ID);

      if(StringLen(tradesJson) > 0) tradesJson += ",";
      tradesJson += StringFormat(
         "{\"externalTicket\":\"%I64u\",\"positionId\":\"%I64d\",\"symbol\":\"%s\",\"side\":\"%s\",\"volume\":%.2f,\"entryPrice\":%.5f,\"exitPrice\":%.5f,\"grossProfit\":%.2f,\"commission\":%.2f,\"swap\":%.2f,\"fee\":%.2f,\"openTime\":\"%s\",\"closeTime\":\"%s\"}",
         dealTicket,
         posId,
         HistoryDealGetString(dealTicket, DEAL_SYMBOL),
         side,
         HistoryDealGetDouble(dealTicket, DEAL_VOLUME),
         HistoryDealGetDouble(dealTicket, DEAL_PRICE),
         HistoryDealGetDouble(dealTicket, DEAL_PRICE),
         HistoryDealGetDouble(dealTicket, DEAL_PROFIT),
         HistoryDealGetDouble(dealTicket, DEAL_COMMISSION),
         HistoryDealGetDouble(dealTicket, DEAL_SWAP),
         HistoryDealGetDouble(dealTicket, DEAL_FEE),
         FormatIsoUtc((datetime)HistoryDealGetInteger(dealTicket, DEAL_TIME)),
         FormatIsoUtc((datetime)HistoryDealGetInteger(dealTicket, DEAL_TIME))
      );
   }

   string payload = "{\"trades\":[" + tradesJson + "],\"accountStats\":" + BuildAccountStatsJson() + "}";
   PostJson("/api/mt5/bridge/sync-history", payload);
   g_lastHistorySync = TimeCurrent();
}
//+------------------------------------------------------------------+
