import React from 'react';
import {
  formatCurrency,
  formatDuration,
  type AnalyticsFilterState,
  type ComputedMetrics,
  type DateFilterPreset,
  type TradeRecord,
  type TradingAccountData,
  type TradingStrategyData,
} from '../../lib/analytics';

export const AnalyticsView: React.FC<{
  metrics: ComputedMetrics;
  filteredTrades: TradeRecord[];
  allTrades: TradeRecord[];
  accounts: TradingAccountData[];
  strategies: TradingStrategyData[];
  filters: AnalyticsFilterState;
  currency: string;
  onChangeFilters: (next: AnalyticsFilterState) => void;
}> = ({
  metrics,
  filteredTrades,
  allTrades,
  accounts,
  strategies,
  filters,
  currency,
  onChangeFilters,
}) => {
  const uniqueSymbols = Array.from(new Set(allTrades.map((t) => t.symbol))).sort();

  const presets: { id: DateFilterPreset; label: string }[] = [
    { id: 'all', label: 'All Time' },
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'This Week' },
    { id: 'month', label: 'This Month' },
    { id: '3m', label: 'Last 3M' },
    { id: '6m', label: 'Last 6M' },
    { id: 'year', label: 'This Year' },
    { id: 'custom', label: 'Custom' },
  ];

  const kpis = [
    { label: 'Win Rate', value: `${metrics.winRate.toFixed(1)}%` },
    { label: 'Loss Rate', value: `${metrics.lossRate.toFixed(1)}%` },
    { label: 'Profit Factor', value: metrics.profitFactor.toFixed(2) },
    { label: 'Average Win', value: formatCurrency(metrics.avgWin, currency) },
    { label: 'Average Loss', value: formatCurrency(-metrics.avgLoss, currency) },
    { label: 'Expected Value / Trade', value: formatCurrency(metrics.expectedValue, currency, true) },
    {
      label: 'Max Drawdown',
      value: `${formatCurrency(-metrics.maxDrawdown, currency)} (${metrics.maxDrawdownPct.toFixed(2)}%)`,
    },
    { label: 'Avg Holding Time', value: formatDuration(metrics.avgHoldingSeconds) },
    {
      label: 'Best Trading Day',
      value: metrics.bestDay
        ? `${formatCurrency(metrics.bestDay.pnl, currency, true)} (${metrics.bestDay.date})`
        : '—',
    },
    {
      label: 'Worst Trading Day',
      value: metrics.worstDay
        ? `${formatCurrency(metrics.worstDay.pnl, currency, true)} (${metrics.worstDay.date})`
        : '—',
    },
    {
      label: 'Best Trading Session',
      value: metrics.bestSession
        ? `${metrics.bestSession.session} (${formatCurrency(metrics.bestSession.pnl, currency, true)})`
        : '—',
    },
    { label: 'Max Consecutive Wins', value: String(metrics.maxConsecutiveWins) },
    { label: 'Max Consecutive Losses', value: String(metrics.maxConsecutiveLosses) },
    { label: 'R:R Performance', value: `1 : ${metrics.avgRiskReward.toFixed(2)}` },
  ];

  const strategyStats = strategies.map((s) => {
    const matching = filteredTrades.filter(
      (t) => (t.journalEntry?.strategyId ?? t.strategyId) === s.id,
    );
    const pnl = matching.reduce((acc, t) => acc + t.netProfit, 0);
    const wins = matching.filter((t) => t.netProfit > 0).length;
    return {
      ...s,
      count: matching.length,
      winRate: matching.length > 0 ? (wins / matching.length) * 100 : 0,
      pnl,
    };
  });

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#0e1116]">
        <div className="flex flex-wrap items-center gap-1.5">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onChangeFilters({ ...filters, preset: p.id })}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                filters.preset === p.id
                  ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-zinc-950'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/[0.05] dark:text-zinc-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={String(filters.accountId)}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                accountId: e.target.value === 'all' ? 'all' : Number(e.target.value),
              })
            }
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
          >
            <option value="all">All MT5 Accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>

          <select
            value={filters.symbol}
            onChange={(e) => onChangeFilters({ ...filters, symbol: e.target.value })}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
          >
            <option value="all">All Instruments</option>
            {uniqueSymbols.map((sym) => (
              <option key={sym} value={sym}>
                {sym}
              </option>
            ))}
          </select>

          <select
            value={String(filters.strategyId)}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                strategyId: e.target.value === 'all' ? 'all' : Number(e.target.value),
              })
            }
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
          >
            <option value="all">All Strategies</option>
            {strategies.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={filters.side}
            onChange={(e) =>
              onChangeFilters({ ...filters, side: e.target.value as 'all' | 'BUY' | 'SELL' })
            }
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
          >
            <option value="all">Buy & Sell</option>
            <option value="BUY">Buy Only</option>
            <option value="SELL">Sell Only</option>
          </select>

          {filters.preset === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={filters.customFrom}
                onChange={(e) => onChangeFilters({ ...filters, customFrom: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
              <input
                type="date"
                value={filters.customTo}
                onChange={(e) => onChangeFilters({ ...filters, customTo: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
          )}
        </div>
      </div>

      {/* 14 Analytics Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#0e1116]"
          >
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">{item.label}</div>
            <div className="mt-1.5 font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* Session & Strategy Breakdown Tables */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Session Performance
          </h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-white/[0.07] dark:text-zinc-400">
                  <th className="py-2 font-medium">Session</th>
                  <th className="py-2 text-right font-medium">Trades</th>
                  <th className="py-2 text-right font-medium">Win Rate</th>
                  <th className="py-2 text-right font-medium">Net P&L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {metrics.sessionBreakdown.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400">
                      No session data in current filter.
                    </td>
                  </tr>
                ) : (
                  metrics.sessionBreakdown.map((s) => (
                    <tr key={s.session}>
                      <td className="py-2.5 font-sans font-semibold text-slate-900 dark:text-white">
                        {s.session}
                      </td>
                      <td className="py-2.5 text-right text-slate-600 dark:text-zinc-300">
                        {s.trades}
                      </td>
                      <td className="py-2.5 text-right text-slate-600 dark:text-zinc-300">
                        {s.winRate.toFixed(1)}%
                      </td>
                      <td
                        className={`py-2.5 text-right font-bold ${
                          s.pnl >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrency(s.pnl, currency, true)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Strategy Performance
          </h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-white/[0.07] dark:text-zinc-400">
                  <th className="py-2 font-medium">Strategy</th>
                  <th className="py-2 text-right font-medium">Trades</th>
                  <th className="py-2 text-right font-medium">Win Rate</th>
                  <th className="py-2 text-right font-medium">Net P&L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {strategyStats.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 font-sans font-semibold text-slate-900 dark:text-white">
                      {s.name}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-zinc-300">
                      {s.count}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-zinc-300">
                      {s.winRate.toFixed(1)}%
                    </td>
                    <td
                      className={`py-2.5 text-right font-bold ${
                        s.pnl >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatCurrency(s.pnl, currency, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
