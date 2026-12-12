import React, { useState } from 'react';
import { Upload, PlusCircle, Link2 } from 'lucide-react';
import {
  formatCurrency,
  type ComputedMetrics,
  type OpenPositionData,
  type TradingAccountData,
} from '../../lib/analytics';
import { EquityCurveChart, PnlBarChart } from './Charts';

interface DashboardViewProps {
  metrics: ComputedMetrics;
  accounts: TradingAccountData[];
  openPositions: OpenPositionData[];
  currency: string;
  onOpenConnectAccount: () => void;
  onOpenImportCsv: () => void;
  onOpenManualTrade: () => void;
  onNavigateLivePositions: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  metrics,
  accounts,
  openPositions,
  currency,
  onOpenConnectAccount,
  onOpenImportCsv,
  onOpenManualTrade,
  onNavigateLivePositions,
}) => {
  const [curveMode, setCurveMode] = useState<'equity' | 'cumulative'>('equity');
  const [barPeriod, setBarPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const kpis = [
    {
      label: 'Account Balance',
      value: formatCurrency(metrics.accountBalance, currency),
      tone: 'neutral',
    },
    {
      label: 'Current Equity',
      value: formatCurrency(metrics.currentEquity, currency),
      tone: metrics.currentEquity >= metrics.accountBalance ? 'pos' : 'neg',
    },
    {
      label: 'Net Monthly P&L',
      value: formatCurrency(metrics.netMonthlyPnl, currency, true),
      tone: metrics.netMonthlyPnl >= 0 ? 'pos' : 'neg',
    },
    {
      label: 'Net Profit',
      value: formatCurrency(metrics.netProfit, currency, true),
      tone: metrics.netProfit >= 0 ? 'pos' : 'neg',
    },
    {
      label: 'Floating P&L',
      value: formatCurrency(metrics.floatingPnl, currency, true),
      tone: metrics.floatingPnl >= 0 ? 'pos' : 'neg',
    },
    {
      label: 'Total Profit',
      value: formatCurrency(metrics.totalProfit, currency),
      tone: 'pos',
    },
    {
      label: 'Total Loss',
      value: formatCurrency(-metrics.totalLoss, currency),
      tone: metrics.totalLoss > 0 ? 'neg' : 'neutral',
    },
    {
      label: 'Win Rate',
      value: `${metrics.winRate.toFixed(1)}%`,
      tone: metrics.winRate >= 50 ? 'pos' : 'neutral',
    },
    {
      label: 'Profit Factor',
      value: metrics.profitFactor.toFixed(2),
      tone: metrics.profitFactor >= 1.5 ? 'pos' : 'neutral',
    },
    {
      label: 'Avg R:R Ratio',
      value: `1 : ${metrics.avgRiskReward.toFixed(2)}`,
      tone: 'neutral',
    },
    {
      label: 'Total Volume',
      value: `${metrics.totalVolume.toFixed(2)} lots`,
      tone: 'neutral',
    },
    {
      label: 'Total Trades',
      value: String(metrics.totalTrades),
      tone: 'neutral',
    },
  ];

  const activeBarData =
    barPeriod === 'daily'
      ? metrics.dailySeries
      : barPeriod === 'weekly'
        ? metrics.weeklySeries
        : metrics.monthlySeries;

  const totalDist = Math.max(1, metrics.winningTrades + metrics.losingTrades + metrics.breakevenTrades);

  return (
    <div className="space-y-6">
      {accounts.length === 0 || metrics.totalTrades === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#0e1116]">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {accounts.length === 0
                  ? 'Connect your MetaTrader 5 account to begin'
                  : 'Your MT5 account is registered — import or stream your first trades'}
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
                All dashboard metrics, equity curves, and risk ratios are calculated exclusively from your real trades stored in PostgreSQL.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenConnectAccount}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-400 dark:text-zinc-950 cursor-pointer"
              >
                <Link2 className="h-3.5 w-3.5" />
                {accounts.length === 0 ? 'Connect MT5 Account' : 'MT5 Bridge Setup'}
              </button>
              {accounts.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={onOpenImportCsv}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-white/10 dark:bg-[#14181f] dark:text-zinc-200 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Import MT5 CSV
                  </button>
                  <button
                    type="button"
                    onClick={onOpenManualTrade}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-white/10 dark:bg-[#14181f] dark:text-zinc-200 cursor-pointer"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    Log Trade
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Account Overview Grid */}
      <section aria-label="Account Overview">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {kpis.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 dark:border-white/[0.07] dark:bg-[#0e1116]"
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                {item.label}
              </div>
              <div
                className={`mt-1.5 font-mono text-lg font-bold tabular-nums tracking-tight ${
                  item.tone === 'pos'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : item.tone === 'neg'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-900 dark:text-white'
                }`}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Primary Charts Row: Equity / Cumulative Returns + Daily / Weekly / Monthly P&L */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116] xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {curveMode === 'equity' ? 'Equity Curve' : 'Cumulative Returns'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Net account progression across closed trades
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-white/[0.05]">
              <button
                type="button"
                onClick={() => setCurveMode('equity')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  curveMode === 'equity'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1a1f27] dark:text-white'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                Equity
              </button>
              <button
                type="button"
                onClick={() => setCurveMode('cumulative')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  curveMode === 'cumulative'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1a1f27] dark:text-white'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                Cumulative P&L
              </button>
            </div>
          </div>
          <EquityCurveChart data={metrics.equityCurve} currency={currency} mode={curveMode} />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116] xl:col-span-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                P&L Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Realized performance by period
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-white/[0.05]">
              {(['daily', 'weekly', 'monthly'] as const).map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setBarPeriod(period)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    barPeriod === period
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1a1f27] dark:text-white'
                      : 'text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
          <PnlBarChart data={activeBarData} currency={currency} />
        </div>
      </div>

      {/* Secondary Distributions: Win/Loss, Profit by Instrument, Long vs Short */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Win / Loss Distribution
          </h3>
          <div className="mt-4 flex h-3 w-full overflow-hidden rounded-md bg-slate-100 dark:bg-white/[0.06]">
            <div
              className="bg-emerald-500"
              style={{ width: `${(metrics.winningTrades / totalDist) * 100}%` }}
            />
            <div
              className="bg-slate-400"
              style={{ width: `${(metrics.breakevenTrades / totalDist) * 100}%` }}
            />
            <div
              className="bg-rose-500"
              style={{ width: `${(metrics.losingTrades / totalDist) * 100}%` }}
            />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
            <div>
              <div className="text-slate-500 dark:text-zinc-400">Wins</div>
              <div className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-400">
                {metrics.winningTrades} ({metrics.winRate.toFixed(1)}%)
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-zinc-400">Losses</div>
              <div className="mt-0.5 font-bold text-rose-600 dark:text-rose-400">
                {metrics.losingTrades} ({metrics.lossRate.toFixed(1)}%)
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-zinc-400">Expectancy</div>
              <div className="mt-0.5 font-bold text-slate-900 dark:text-white">
                {formatCurrency(metrics.expectedValue, currency, true)}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Profit by Instrument
          </h3>
          <div className="mt-3 space-y-2.5">
            {metrics.symbolBreakdown.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-zinc-500">No instrument data yet.</p>
            ) : (
              metrics.symbolBreakdown.slice(0, 5).map((item) => {
                const maxPnl = Math.max(
                  1,
                  ...metrics.symbolBreakdown.map((s) => Math.abs(s.pnl)),
                );
                const widthPct = Math.max(6, (Math.abs(item.pnl) / maxPnl) * 100);
                return (
                  <div key={item.symbol} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {item.symbol}
                        <span className="ml-1.5 font-normal text-slate-500 dark:text-zinc-500">
                          · {item.trades}t
                        </span>
                      </span>
                      <span
                        className={
                          item.pnl >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }
                      >
                        {formatCurrency(item.pnl, currency, true)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded bg-slate-100 dark:bg-white/[0.05]">
                      <div
                        className={`h-1.5 rounded ${
                          item.pnl >= 0 ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Long vs Short Performance
          </h3>
          <div className="mt-4 space-y-4">
            {[
              { label: 'Long (BUY)', stats: metrics.longStats },
              { label: 'Short (SELL)', stats: metrics.shortStats },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-b-0 last:pb-0 dark:border-white/[0.06]"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {row.label}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                    {row.stats.trades} trades · {row.stats.winRate}% win rate
                  </div>
                </div>
                <div
                  className={`font-mono text-sm font-bold tabular-nums ${
                    row.stats.pnl >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatCurrency(row.stats.pnl, currency, true)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Trading Positions Snapshot */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Live Open Positions ({openPositions.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Streamed in real time via WebSocket without refreshing
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateLivePositions}
            className="text-xs font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 cursor-pointer"
          >
            Open Live Terminal
          </button>
        </div>

        {openPositions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-white/10 dark:text-zinc-500">
            No open positions currently active on your connected MT5 accounts.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-white/[0.07] dark:text-zinc-400">
                  <th className="py-2 pr-3 font-medium">Symbol</th>
                  <th className="py-2 px-3 font-medium">Side</th>
                  <th className="py-2 px-3 text-right font-medium">Lots</th>
                  <th className="py-2 px-3 text-right font-medium">Entry</th>
                  <th className="py-2 px-3 text-right font-medium">Market</th>
                  <th className="py-2 px-3 text-right font-medium">SL / TP</th>
                  <th className="py-2 pl-3 text-right font-medium">Floating P&L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {openPositions.slice(0, 6).map((pos) => (
                  <tr key={pos.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-white">
                      {pos.symbol}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-semibold ${
                        pos.side === 'BUY'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {pos.side}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700 dark:text-zinc-300">
                      {pos.volume.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700 dark:text-zinc-300">
                      {pos.entryPrice}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700 dark:text-zinc-300">
                      {pos.currentPrice}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-500 dark:text-zinc-400">
                      {pos.stopLoss ?? '—'} / {pos.takeProfit ?? '—'}
                    </td>
                    <td
                      className={`py-2.5 pl-3 text-right font-semibold ${
                        pos.floatingProfit >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatCurrency(pos.floatingProfit, currency, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
