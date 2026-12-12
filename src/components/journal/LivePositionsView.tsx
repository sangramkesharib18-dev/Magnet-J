import React from 'react';
import {
  formatCurrency,
  type OpenPositionData,
  type TradingAccountData,
} from '../../lib/analytics';

export const LivePositionsView: React.FC<{
  accounts: TradingAccountData[];
  openPositions: OpenPositionData[];
  currency: string;
  wsConnected: boolean;
  onGoToSettings: () => void;
}> = ({ accounts, openPositions, currency, wsConnected, onGoToSettings }) => {
  const balance = accounts.reduce((s, a) => s + a.balance, 0);
  const equity = accounts.reduce((s, a) => s + a.equity, 0) || balance;
  const usedMargin = accounts.reduce((s, a) => s + a.margin, 0);
  const freeMargin = accounts.reduce((s, a) => s + a.freeMargin, 0);
  const leverage = accounts[0]?.leverage ?? 100;
  const floatingTotal = openPositions.reduce((s, p) => s + p.floatingProfit, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Balance', value: formatCurrency(balance, currency) },
          { label: 'Equity', value: formatCurrency(equity, currency) },
          { label: 'Used Margin', value: formatCurrency(usedMargin, currency) },
          { label: 'Free Margin', value: formatCurrency(freeMargin, currency) },
          { label: 'Leverage', value: `1:${leverage}` },
          {
            label: 'Floating P&L',
            value: formatCurrency(floatingTotal, currency, true),
            color: floatingTotal >= 0 ? 'pos' : 'neg',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-white/[0.07] dark:bg-[#0e1116]"
          >
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">{card.label}</div>
            <div
              className={`mt-1 font-mono text-base font-bold tabular-nums ${
                card.color === 'pos'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : card.color === 'neg'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-900 dark:text-white'
              }`}
            >
              {card.value}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Active MT5 Positions
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              WebSocket stream: {wsConnected ? 'Connected' : 'Reconnecting'} · Open positions are stored separately from closed journal trades
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToSettings}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5 cursor-pointer"
          >
            MT5 Connector Settings
          </button>
        </div>

        {openPositions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 py-12 text-center text-xs text-slate-500 dark:border-white/10 dark:text-zinc-500">
            No live open positions detected. Start the local MT5 Python or MQL5 connector to stream active trades in real time.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-white/[0.07] dark:text-zinc-400">
                  <th className="py-2.5 pr-3 font-medium">Symbol</th>
                  <th className="py-2.5 px-3 font-medium">Side</th>
                  <th className="py-2.5 px-3 text-right font-medium">Size</th>
                  <th className="py-2.5 px-3 text-right font-medium">Entry Price</th>
                  <th className="py-2.5 px-3 text-right font-medium">Market Price</th>
                  <th className="py-2.5 px-3 text-right font-medium">Stop Loss</th>
                  <th className="py-2.5 px-3 text-right font-medium">Take Profit</th>
                  <th className="py-2.5 px-3 text-right font-medium">Floating P&L</th>
                  <th className="py-2.5 px-3 text-right font-medium">Swap</th>
                  <th className="py-2.5 px-3 text-right font-medium">Comm</th>
                  <th className="py-2.5 pl-3 text-right font-medium">Open Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {openPositions.map((pos) => (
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
                    <td className="py-2.5 px-3 text-right text-slate-900 dark:text-white">
                      {pos.currentPrice}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-500 dark:text-zinc-400">
                      {pos.stopLoss ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-500 dark:text-zinc-400">
                      {pos.takeProfit ?? '—'}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-semibold ${
                        pos.floatingProfit >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatCurrency(pos.floatingProfit, currency, true)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-500 dark:text-zinc-400">
                      {formatCurrency(pos.swap, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-500 dark:text-zinc-400">
                      {formatCurrency(pos.commission, currency)}
                    </td>
                    <td className="py-2.5 pl-3 text-right text-slate-500 dark:text-zinc-400">
                      {new Date(pos.openTime).toISOString().replace('T', ' ').slice(0, 16)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
