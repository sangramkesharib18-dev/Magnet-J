export interface NormalizedTradeInput {
  externalTicket: string;
  positionId?: string | null;
  symbol: string;
  side: 'BUY' | 'SELL';
  volume: number;
  entryPrice: number;
  exitPrice: number;
  stopLoss?: number | null;
  takeProfit?: number | null;
  grossProfit: number;
  commission: number;
  swap: number;
  fee: number;
  openTime: string;
  closeTime: string;
  isPartialClose?: boolean;
  dealCount?: number;
  comment?: string | null;
  source?: 'mt5' | 'csv' | 'manual';
  currency?: string;
}

export function classifyTradingSession(isoOrDate: Date): string {
  const utcHour = isoOrDate.getUTCHours();
  if (utcHour >= 12 && utcHour < 16) return 'Overlap';
  if (utcHour >= 7 && utcHour < 12) return 'London';
  if (utcHour >= 16 && utcHour < 21) return 'New York';
  return 'Asian';
}

function parseMt5Number(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/\s+/g, '').replace(/,/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function parseMt5Date(raw: string | undefined): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // MT5 format: 2026.03.14 09:30:15 or 2026-03-14 09:30:15
  const dotMatch = trimmed.match(
    /^(\d{4})[./-](\d{2})[./-](\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?)?/,
  );
  if (dotMatch) {
    const [, y, m, d, hh = '00', mm = '00', ss = '00'] = dotMatch;
    const parsed = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}Z`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseMt5TradeReport(content: string, currency = 'USD'): NormalizedTradeInput[] {
  const trimmed = content.trim();
  if (!trimmed) return [];

  // Handle MT5 HTML Report tables if user exports ReportHistory.html
  if (trimmed.toLowerCase().includes('<table') && trimmed.toLowerCase().includes('<tr')) {
    return parseMt5HtmlReport(trimmed, currency);
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) return [];

  const headerLine = lines[0];
  const delimiter = headerLine.includes('\t')
    ? '\t'
    : headerLine.includes(';')
      ? ';'
      : ',';

  const headers = splitDelimitedLine(headerLine, delimiter).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, ''),
  );

  const findCol = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

  const idxTicket = findCol(['ticket', 'position', 'deal', 'order', 'id']);
  const idxPosId = findCol(['positionid', 'posid']);
  const idxOpenTime = findCol(['opentime', 'timeopen', 'open', 'time']);
  const idxCloseTime = findCol(['closetime', 'timeclose', 'close']);
  const idxType = findCol(['type', 'side', 'direction']);
  const idxVolume = findCol(['volume', 'lots', 'lot', 'size']);
  const idxSymbol = findCol(['symbol', 'instrument', 'pair']);
  const idxEntry = findCol(['entryprice', 'openprice', 'priceopen', 'price']);
  const idxExit = findCol(['exitprice', 'closeprice', 'priceclose']);
  const idxSl = findCol(['sl', 'stoploss']);
  const idxTp = findCol(['tp', 'takeprofit']);
  const idxCommission = findCol(['commission', 'comm']);
  const idxSwap = findCol(['swap']);
  const idxFee = findCol(['fee']);
  const idxProfit = findCol(['profit', 'pnl', 'grossprofit']);
  const idxComment = findCol(['comment', 'note']);

  const parsed: NormalizedTradeInput[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitDelimitedLine(lines[i], delimiter);
    if (cols.length < 4) continue;

    const rawSymbol = idxSymbol >= 0 ? cols[idxSymbol]?.toUpperCase().trim() : '';
    if (!rawSymbol) continue;

    const rawType = (idxType >= 0 ? cols[idxType] : 'BUY').toUpperCase();
    if (rawType.includes('BALANCE') || rawType.includes('CREDIT')) continue;
    const side: 'BUY' | 'SELL' = rawType.includes('SELL') ? 'SELL' : 'BUY';

    const openDate = parseMt5Date(idxOpenTime >= 0 ? cols[idxOpenTime] : undefined);
    const closeDate =
      parseMt5Date(idxCloseTime >= 0 ? cols[idxCloseTime] : undefined) ?? openDate;
    if (!openDate || !closeDate) continue;

    const volume = Math.abs(parseMt5Number(idxVolume >= 0 ? cols[idxVolume] : '0.01'));
    if (volume <= 0) continue;

    const entryPrice = parseMt5Number(idxEntry >= 0 ? cols[idxEntry] : '0');
    const exitPrice =
      idxExit >= 0 ? parseMt5Number(cols[idxExit]) : entryPrice;
    const slRaw = idxSl >= 0 ? parseMt5Number(cols[idxSl]) : 0;
    const tpRaw = idxTp >= 0 ? parseMt5Number(cols[idxTp]) : 0;
    const grossProfit = parseMt5Number(idxProfit >= 0 ? cols[idxProfit] : '0');
    const commission = parseMt5Number(idxCommission >= 0 ? cols[idxCommission] : '0');
    const swap = parseMt5Number(idxSwap >= 0 ? cols[idxSwap] : '0');
    const fee = parseMt5Number(idxFee >= 0 ? cols[idxFee] : '0');

    const rawTicket =
      idxTicket >= 0 && cols[idxTicket]
        ? cols[idxTicket].trim()
        : `${rawSymbol}-${side}-${openDate.getTime()}-${volume}`;

    parsed.push({
      externalTicket: rawTicket,
      positionId: idxPosId >= 0 ? cols[idxPosId]?.trim() || null : rawTicket,
      symbol: rawSymbol,
      side,
      volume,
      entryPrice,
      exitPrice,
      stopLoss: slRaw > 0 ? slRaw : null,
      takeProfit: tpRaw > 0 ? tpRaw : null,
      grossProfit,
      commission,
      swap,
      fee,
      openTime: openDate.toISOString(),
      closeTime: closeDate.toISOString(),
      comment: idxComment >= 0 ? cols[idxComment] || null : null,
      source: 'csv',
      currency,
    });
  }

  return parsed;
}

function parseMt5HtmlReport(html: string, currency: string): NormalizedTradeInput[] {
  const rows = html.match(/<tr[\s\S]*?<\/tr>/gi) || [];
  const results: NormalizedTradeInput[] = [];

  for (const row of rows) {
    const cells = Array.from(row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map((m) =>
      m[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim(),
    );
    if (cells.length < 11) continue;

    // MT5 Positions table format:
    // Time | Position | Symbol | Type | Volume | Price | S / L | T / P | Time | Price | Commission | Swap | Profit
    const openDate = parseMt5Date(cells[0]);
    const ticket = cells[1];
    const symbol = cells[2]?.toUpperCase();
    const typeRaw = cells[3]?.toUpperCase();
    if (!openDate || !ticket || !symbol) continue;
    if (!typeRaw?.includes('BUY') && !typeRaw?.includes('SELL')) continue;

    const side: 'BUY' | 'SELL' = typeRaw.includes('SELL') ? 'SELL' : 'BUY';
    const volume = Math.abs(parseMt5Number(cells[4]));
    const entryPrice = parseMt5Number(cells[5]);
    const sl = parseMt5Number(cells[6]);
    const tp = parseMt5Number(cells[7]);
    const closeDate = parseMt5Date(cells[8]) ?? openDate;
    const exitPrice = parseMt5Number(cells[9]);
    const commission = parseMt5Number(cells[10]);
    const swap = parseMt5Number(cells[11]);
    const grossProfit = parseMt5Number(cells[12] ?? cells[cells.length - 1]);

    if (volume <= 0) continue;

    results.push({
      externalTicket: ticket,
      positionId: ticket,
      symbol,
      side,
      volume,
      entryPrice,
      exitPrice,
      stopLoss: sl > 0 ? sl : null,
      takeProfit: tp > 0 ? tp : null,
      grossProfit,
      commission,
      swap,
      fee: 0,
      openTime: openDate.toISOString(),
      closeTime: closeDate.toISOString(),
      source: 'csv',
      currency,
    });
  }

  return results;
}

export const MT5_CSV_TEMPLATE = [
  'Ticket,PositionId,Symbol,Type,Volume,OpenTime,OpenPrice,CloseTime,ClosePrice,SL,TP,Commission,Swap,Fee,Profit,Comment',
  '104829101,104829101,XAUUSD,BUY,0.50,2026.03.10 08:15:00,2912.40,2026.03.10 10:42:00,2924.80,2906.00,2925.00,-3.50,0.00,0.00,620.00,London sweep breakout',
  '104829144,104829144,EURUSD,SELL,1.00,2026.03.11 13:20:00,1.08940,2026.03.11 15:05:00,1.08720,1.09100,1.08700,-7.00,-1.20,0.00,220.00,NY open order block',
].join('\n');
