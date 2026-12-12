export interface UserProfileData {
  id: number;
  uid: string;
  email: string;
  name: string;
  phone: string;
  timezone: string;
  baseCurrency: string;
}

export interface TradingAccountData {
  id: number;
  userId: number;
  label: string;
  broker: string;
  server: string;
  accountNumber: string;
  accountType: string;
  currency: string;
  leverage: number;
  balance: number;
  equity: number;
  margin: number;
  freeMargin: number;
  marginLevel: number;
  bridgeTokenPrefix: string;
  connectionStatus: string;
  lastSyncAt: string | null;
  lastHeartbeatAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface OpenPositionData {
  id: number;
  userId: number;
  accountId: number;
  externalTicket: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  volume: number;
  entryPrice: number;
  currentPrice: number;
  stopLoss: number | null;
  takeProfit: number | null;
  floatingProfit: number;
  swap: number;
  commission: number;
  openTime: string;
  comment: string | null;
  updatedAt: string;
}

export interface TradingStrategyData {
  id: number;
  userId: number;
  name: string;
  description: string | null;
  rules: string | null;
  targetRiskReward: number | null;
  color: string;
}

export interface JournalEntryData {
  id: number;
  userId: number;
  tradeId: number;
  strategyId: number | null;
  setup: string | null;
  entryReason: string | null;
  exitReason: string | null;
  marketConditions: string | null;
  emotionalState: string | null;
  mistakesMade: string | null;
  lessonsLearned: string | null;
  notes: string | null;
  tags: string[];
  rating: number | null;
  followedPlan: boolean;
  updatedAt: string;
}

export interface TradeScreenshotData {
  id: number;
  tradeId: number;
  caption: string | null;
  timeframe: string | null;
  imageDataUrl: string;
  createdAt: string;
}

export interface TradeRecord {
  id: number;
  userId: number;
  accountId: number;
  externalTicket: string;
  positionId: string | null;
  symbol: string;
  side: 'BUY' | 'SELL';
  volume: number;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number | null;
  takeProfit: number | null;
  grossProfit: number;
  commission: number;
  swap: number;
  fee: number;
  netProfit: number;
  riskAmount: number | null;
  riskRewardRatio: number | null;
  openTime: string;
  closeTime: string;
  holdingSeconds: number;
  session: string;
  isPartialClose: boolean;
  dealCount: number;
  strategyId: number | null;
  currency: string;
  source: string;
  comment: string | null;
  journalEntry: JournalEntryData | null;
  screenshots: TradeScreenshotData[];
}

export interface RiskSettingsData {
  id: number;
  userId: number;
  accountId: number | null;
  dailyLossLimit: number;
  weeklyLossLimit: number;
  maxDrawdownLimitPct: number;
  maxRiskPerTradePct: number;
  maxDailyTrades: number;
  maxLotSize: number;
  maxConsecutiveLosses: number;
}

export interface SyncLogData {
  id: number;
  accountId: number;
  syncType: string;
  status: string;
  tradesImported: number;
  duplicatesSkipped: number;
  positionsUpdated: number;
  message: string | null;
  createdAt: string;
}

export interface WorkspaceSnapshot {
  user: UserProfileData;
  accounts: TradingAccountData[];
  strategies: TradingStrategyData[];
  riskSettings: RiskSettingsData;
  openPositions: OpenPositionData[];
  trades: TradeRecord[];
  syncLogs: SyncLogData[];
}

export type DateFilterPreset =
  | 'all'
  | 'today'
  | 'week'
  | 'month'
  | '3m'
  | '6m'
  | 'year'
  | 'custom';

export interface AnalyticsFilterState {
  accountId: number | 'all';
  preset: DateFilterPreset;
  customFrom: string;
  customTo: string;
  symbol: string;
  strategyId: number | 'all';
  side: 'all' | 'BUY' | 'SELL';
}

export const DEFAULT_JOURNAL_TAGS = [
  'Breakout',
  'Support and resistance',
  'Liquidity sweep',
  'Order block',
  'FVG',
  'Trend following',
  'Scalping',
  'Day trading',
];

export function filterTrades(
  allTrades: TradeRecord[],
  filters: AnalyticsFilterState,
): TradeRecord[] {
  const now = new Date();
  let startMs: number | null = null;
  let endMs: number | null = null;

  if (filters.preset === 'today') {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    startMs = start.getTime();
  } else if (filters.preset === 'week') {
    const day = now.getUTCDay();
    const diff = day === 0 ? 6 : day - 1;
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diff),
    );
    startMs = start.getTime();
  } else if (filters.preset === 'month') {
    startMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  } else if (filters.preset === '3m') {
    startMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 3, now.getUTCDate());
  } else if (filters.preset === '6m') {
    startMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 6, now.getUTCDate());
  } else if (filters.preset === 'year') {
    startMs = Date.UTC(now.getUTCFullYear(), 0, 1);
  } else if (filters.preset === 'custom') {
    if (filters.customFrom) {
      startMs = new Date(`${filters.customFrom}T00:00:00Z`).getTime();
    }
    if (filters.customTo) {
      endMs = new Date(`${filters.customTo}T23:59:59Z`).getTime();
    }
  }

  return allTrades.filter((t) => {
    if (filters.accountId !== 'all' && t.accountId !== filters.accountId) return false;
    if (filters.symbol !== 'all' && t.symbol !== filters.symbol) return false;
    if (filters.side !== 'all' && t.side !== filters.side) return false;
    if (filters.strategyId !== 'all') {
      const stratId = t.journalEntry?.strategyId ?? t.strategyId;
      if (stratId !== filters.strategyId) return false;
    }
    const closeMs = new Date(t.closeTime).getTime();
    if (startMs !== null && closeMs < startMs) return false;
    if (endMs !== null && closeMs > endMs) return false;
    return true;
  });
}

export interface ComputedMetrics {
  accountBalance: number;
  currentEquity: number;
  usedMargin: number;
  freeMargin: number;
  leverage: number;
  floatingPnl: number;
  totalProfit: number;
  totalLoss: number;
  netProfit: number;
  totalVolume: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  breakevenTrades: number;
  winRate: number;
  lossRate: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  expectedValue: number;
  avgRiskReward: number;
  maxDrawdown: number;
  maxDrawdownPct: number;
  avgHoldingSeconds: number;
  maxConsecutiveWins: number;
  maxConsecutiveLosses: number;
  currentConsecutiveLosses: number;
  bestDay: { date: string; pnl: number } | null;
  worstDay: { date: string; pnl: number } | null;
  bestSession: { session: string; pnl: number; winRate: number; count: number } | null;
  dailyMap: Record<
    string,
    { date: string; pnl: number; count: number; wins: number; losses: number; trades: TradeRecord[] }
  >;
  equityCurve: { label: string; equity: number; cumulativePnl: number; date: string }[];
  dailySeries: { label: string; pnl: number; trades: number }[];
  weeklySeries: { label: string; pnl: number; trades: number }[];
  monthlySeries: { label: string; pnl: number; trades: number }[];
  symbolBreakdown: { symbol: string; pnl: number; trades: number; wins: number; volume: number }[];
  longStats: { trades: number; wins: number; pnl: number; winRate: number };
  shortStats: { trades: number; wins: number; pnl: number; winRate: number };
  sessionBreakdown: { session: string; pnl: number; trades: number; wins: number; winRate: number }[];
  todayPnl: number;
  todayTradesCount: number;
  weekPnl: number;
  netMonthlyPnl: number;
  totalExposureLots: number;
  avgLotSize: number;
}

export function computeAnalytics(
  tradesInput: TradeRecord[],
  accounts: TradingAccountData[],
  openPositions: OpenPositionData[],
  selectedAccountId: number | 'all' = 'all',
): ComputedMetrics {
  const activeAccounts =
    selectedAccountId === 'all'
      ? accounts
      : accounts.filter((a) => a.id === selectedAccountId);

  const activePositions =
    selectedAccountId === 'all'
      ? openPositions
      : openPositions.filter((p) => p.accountId === selectedAccountId);

  const floatingPnl = activePositions.reduce(
    (sum, p) => sum + p.floatingProfit + p.swap + p.commission,
    0,
  );
  const accountBalance = activeAccounts.reduce((sum, a) => sum + a.balance, 0);
  const recordedEquity = activeAccounts.reduce((sum, a) => sum + a.equity, 0);
  const currentEquity =
    recordedEquity > 0 ? recordedEquity : accountBalance + floatingPnl;
  const usedMargin = activeAccounts.reduce((sum, a) => sum + a.margin, 0);
  const freeMargin = activeAccounts.reduce((sum, a) => sum + a.freeMargin, 0);
  const leverage = activeAccounts[0]?.leverage ?? 100;

  const chronological = [...tradesInput].sort(
    (a, b) => new Date(a.closeTime).getTime() - new Date(b.closeTime).getTime(),
  );

  let totalProfit = 0;
  let totalLoss = 0;
  let totalVolume = 0;
  let winningTrades = 0;
  let losingTrades = 0;
  let breakevenTrades = 0;
  let totalHolding = 0;
  let rrSum = 0;
  let rrCount = 0;

  let curWinStreak = 0;
  let maxWinStreak = 0;
  let curLossStreak = 0;
  let maxLossStreak = 0;

  const dailyMap: ComputedMetrics['dailyMap'] = {};
  const weeklyMap = new Map<string, { pnl: number; trades: number }>();
  const monthlyMap = new Map<string, { pnl: number; trades: number }>();
  const symbolMap = new Map<string, { pnl: number; trades: number; wins: number; volume: number }>();
  const sessionMap = new Map<string, { pnl: number; trades: number; wins: number }>();

  let longTrades = 0;
  let longWins = 0;
  let longPnl = 0;
  let shortTrades = 0;
  let shortWins = 0;
  let shortPnl = 0;

  const totalClosedPnl = chronological.reduce((acc, t) => acc + t.netProfit, 0);
  const startingBalance =
    accountBalance > 0 ? Math.max(0, accountBalance - totalClosedPnl) : 0;

  let cumulativePnl = 0;
  let peakEquity = startingBalance;
  let maxDrawdown = 0;
  let maxDrawdownPct = 0;

  const equityCurve: ComputedMetrics['equityCurve'] = [
    {
      label: 'Start',
      equity: Number(startingBalance.toFixed(2)),
      cumulativePnl: 0,
      date: chronological[0]?.closeTime.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
    },
  ];

  for (const t of chronological) {
    const net = t.netProfit;
    totalVolume += t.volume;
    totalHolding += t.holdingSeconds;

    if (net > 0) {
      totalProfit += net;
      winningTrades += 1;
      curWinStreak += 1;
      curLossStreak = 0;
      if (curWinStreak > maxWinStreak) maxWinStreak = curWinStreak;
    } else if (net < 0) {
      totalLoss += Math.abs(net);
      losingTrades += 1;
      curLossStreak += 1;
      curWinStreak = 0;
      if (curLossStreak > maxLossStreak) maxLossStreak = curLossStreak;
    } else {
      breakevenTrades += 1;
      curWinStreak = 0;
      curLossStreak = 0;
    }

    if (typeof t.riskRewardRatio === 'number' && Number.isFinite(t.riskRewardRatio)) {
      rrSum += t.riskRewardRatio;
      rrCount += 1;
    }

    cumulativePnl += net;
    const eq = startingBalance + cumulativePnl;
    if (eq > peakEquity) peakEquity = eq;
    const dd = peakEquity - eq;
    if (dd > maxDrawdown) {
      maxDrawdown = dd;
      if (peakEquity > 0) {
        maxDrawdownPct = (dd / peakEquity) * 100;
      }
    }

    const closeDate = t.closeTime.slice(0, 10);
    equityCurve.push({
      label: `#${t.externalTicket}`,
      equity: Number(eq.toFixed(2)),
      cumulativePnl: Number(cumulativePnl.toFixed(2)),
      date: closeDate,
    });

    if (!dailyMap[closeDate]) {
      dailyMap[closeDate] = {
        date: closeDate,
        pnl: 0,
        count: 0,
        wins: 0,
        losses: 0,
        trades: [],
      };
    }
    dailyMap[closeDate].pnl = Number((dailyMap[closeDate].pnl + net).toFixed(2));
    dailyMap[closeDate].count += 1;
    if (net > 0) dailyMap[closeDate].wins += 1;
    if (net < 0) dailyMap[closeDate].losses += 1;
    dailyMap[closeDate].trades.push(t);

    const dObj = new Date(t.closeTime);
    const weekStart = new Date(
      Date.UTC(
        dObj.getUTCFullYear(),
        dObj.getUTCMonth(),
        dObj.getUTCDate() - ((dObj.getUTCDay() + 6) % 7),
      ),
    )
      .toISOString()
      .slice(0, 10);
    const wCurr = weeklyMap.get(weekStart) ?? { pnl: 0, trades: 0 };
    wCurr.pnl = Number((wCurr.pnl + net).toFixed(2));
    wCurr.trades += 1;
    weeklyMap.set(weekStart, wCurr);

    const monthKey = closeDate.slice(0, 7);
    const mCurr = monthlyMap.get(monthKey) ?? { pnl: 0, trades: 0 };
    mCurr.pnl = Number((mCurr.pnl + net).toFixed(2));
    mCurr.trades += 1;
    monthlyMap.set(monthKey, mCurr);

    const sCurr = symbolMap.get(t.symbol) ?? { pnl: 0, trades: 0, wins: 0, volume: 0 };
    sCurr.pnl = Number((sCurr.pnl + net).toFixed(2));
    sCurr.trades += 1;
    if (net > 0) sCurr.wins += 1;
    sCurr.volume = Number((sCurr.volume + t.volume).toFixed(2));
    symbolMap.set(t.symbol, sCurr);

    const sessCurr = sessionMap.get(t.session) ?? { pnl: 0, trades: 0, wins: 0 };
    sessCurr.pnl = Number((sessCurr.pnl + net).toFixed(2));
    sessCurr.trades += 1;
    if (net > 0) sessCurr.wins += 1;
    sessionMap.set(t.session, sessCurr);

    if (t.side === 'BUY') {
      longTrades += 1;
      if (net > 0) longWins += 1;
      longPnl += net;
    } else {
      shortTrades += 1;
      if (net > 0) shortWins += 1;
      shortPnl += net;
    }
  }

  const totalTrades = chronological.length;
  const netProfit = Number((totalProfit - totalLoss).toFixed(2));
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
  const lossRate = totalTrades > 0 ? (losingTrades / totalTrades) * 100 : 0;
  const profitFactor =
    totalLoss > 0 ? totalProfit / totalLoss : totalProfit > 0 ? totalProfit : 0;
  const avgWin = winningTrades > 0 ? totalProfit / winningTrades : 0;
  const avgLoss = losingTrades > 0 ? totalLoss / losingTrades : 0;
  const expectedValue =
    totalTrades > 0
      ? (winRate / 100) * avgWin - (lossRate / 100) * avgLoss
      : 0;
  const avgRiskReward =
    rrCount > 0 ? rrSum / rrCount : avgLoss > 0 ? avgWin / avgLoss : 0;
  const avgHoldingSeconds = totalTrades > 0 ? Math.round(totalHolding / totalTrades) : 0;

  const dailyList = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));
  let bestDay: { date: string; pnl: number } | null = null;
  let worstDay: { date: string; pnl: number } | null = null;
  for (const d of dailyList) {
    if (!bestDay || d.pnl > bestDay.pnl) bestDay = { date: d.date, pnl: d.pnl };
    if (!worstDay || d.pnl < worstDay.pnl) worstDay = { date: d.date, pnl: d.pnl };
  }

  const sessionBreakdown = Array.from(sessionMap.entries())
    .map(([session, s]) => ({
      session,
      pnl: s.pnl,
      trades: s.trades,
      wins: s.wins,
      winRate: s.trades > 0 ? (s.wins / s.trades) * 100 : 0,
    }))
    .sort((a, b) => b.pnl - a.pnl);

  const bestSession = sessionBreakdown[0]
    ? {
        session: sessionBreakdown[0].session,
        pnl: sessionBreakdown[0].pnl,
        winRate: sessionBreakdown[0].winRate,
        count: sessionBreakdown[0].trades,
      }
    : null;

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayStats = dailyMap[todayKey];

  const now = new Date();
  const weekStartDate = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() - ((now.getUTCDay() + 6) % 7),
    ),
  )
    .toISOString()
    .slice(0, 10);
  const weekPnl = weeklyMap.get(weekStartDate)?.pnl ?? 0;

  const currentMonthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const netMonthlyPnl = monthlyMap.get(currentMonthKey)?.pnl ?? 0;

  const totalExposureLots = activePositions.reduce((sum, p) => sum + p.volume, 0);
  const avgLotSize = totalTrades > 0 ? totalVolume / totalTrades : 0;

  return {
    accountBalance,
    currentEquity,
    usedMargin,
    freeMargin,
    leverage,
    floatingPnl: Number(floatingPnl.toFixed(2)),
    totalProfit: Number(totalProfit.toFixed(2)),
    totalLoss: Number(totalLoss.toFixed(2)),
    netProfit,
    totalVolume: Number(totalVolume.toFixed(2)),
    totalTrades,
    winningTrades,
    losingTrades,
    breakevenTrades,
    winRate: Number(winRate.toFixed(1)),
    lossRate: Number(lossRate.toFixed(1)),
    profitFactor: Number(profitFactor.toFixed(2)),
    avgWin: Number(avgWin.toFixed(2)),
    avgLoss: Number(avgLoss.toFixed(2)),
    expectedValue: Number(expectedValue.toFixed(2)),
    avgRiskReward: Number(avgRiskReward.toFixed(2)),
    maxDrawdown: Number(maxDrawdown.toFixed(2)),
    maxDrawdownPct: Number(maxDrawdownPct.toFixed(2)),
    avgHoldingSeconds,
    maxConsecutiveWins: maxWinStreak,
    maxConsecutiveLosses: maxLossStreak,
    currentConsecutiveLosses: curLossStreak,
    bestDay,
    worstDay,
    bestSession,
    dailyMap,
    equityCurve,
    dailySeries: dailyList.slice(-20).map((d) => ({
      label: d.date.slice(5),
      pnl: d.pnl,
      trades: d.count,
    })),
    weeklySeries: Array.from(weeklyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([w, v]) => ({ label: w.slice(5), pnl: v.pnl, trades: v.trades })),
    monthlySeries: Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([m, v]) => ({ label: m, pnl: v.pnl, trades: v.trades })),
    symbolBreakdown: Array.from(symbolMap.entries())
      .map(([symbol, s]) => ({ symbol, ...s }))
      .sort((a, b) => b.pnl - a.pnl),
    longStats: {
      trades: longTrades,
      wins: longWins,
      pnl: Number(longPnl.toFixed(2)),
      winRate: longTrades > 0 ? Number(((longWins / longTrades) * 100).toFixed(1)) : 0,
    },
    shortStats: {
      trades: shortTrades,
      wins: shortWins,
      pnl: Number(shortPnl.toFixed(2)),
      winRate: shortTrades > 0 ? Number(((shortWins / shortTrades) * 100).toFixed(1)) : 0,
    },
    sessionBreakdown,
    todayPnl: todayStats?.pnl ?? 0,
    todayTradesCount: todayStats?.count ?? 0,
    weekPnl,
    netMonthlyPnl,
    totalExposureLots: Number(totalExposureLots.toFixed(2)),
    avgLotSize: Number(avgLotSize.toFixed(2)),
  };
}

export function formatCurrency(value: number, currency = 'USD', signed = false): string {
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.length === 3 ? currency : 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  if (value < 0) return `-${formatted}`;
  if (signed && value > 0) return `+${formatted}`;
  return formatted;
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return '0m';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24);
    const remHrs = hrs % 24;
    return `${days}d ${remHrs}h`;
  }
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}
