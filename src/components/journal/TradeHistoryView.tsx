import React, { useMemo, useState } from 'react';
import { Search, Download, Trash2, BookOpen, Upload, PlusCircle } from 'lucide-react';
import {
  formatCurrency,
  formatDuration,
  type TradeRecord,
  type TradingStrategyData,
} from '../../lib/analytics';
import { authFetch } from '../../lib/firebase';

export const TradeHistoryView: React.FC<{
  trades: TradeRecord[];
  strategies: TradingStrategyData[];
  currency: string;
  onOpenJournal: (tradeId: number) => void;
  onOpenImportCsv: () => void;
  onOpenManualTrade: () => void;
  onRefresh: () => void;
}> = ({
  trades,
  strategies,
  currency,
  onOpenJournal,
  onOpenImportCsv,
  onOpenManualTrade,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [sideFilter, setSideFilter] = useState<'all' | 'BUY' | 'SELL'>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | 'win' | 'loss'>('all');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const strategyMap = useMemo(
    () => new Map(strategies.map((s) => [s.id, s.name])),
    [strategies],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trades.filter((t) => {
      if (sideFilter !== 'all' && t.side !== sideFilter) return false;
      if (outcomeFilter === 'win' && t.netProfit <= 0) return false;
      if (outcomeFilter === 'loss' && t.netProfit >= 0) return false;
      if (!q) return true;
      return (
        t.symbol.toLowerCase().includes(q) ||
        t.externalTicket.toLowerCase().includes(q) ||
        (t.comment ?? '').toLowerCase().includes(q) ||
        (t.journalEntry?.setup ?? '').toLowerCase().includes(q) ||
        (t.journalEntry?.tags ?? []).some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [trades, search, sideFilter, outcomeFilter]);

  const handleExportCsv = () => {
    const headers = [
      'Ticket',
      'Date',
      'Symbol',
      'Side',
      'Volume',
      'Entry',
      'Exit',
      'SL',
      'TP',
      'GrossProfit',
      'Commission',
      'Swap',
      'NetProfit',
      'DurationSec',
      'RR',
      'Session',
    ];
    const rows = filtered.map((t) => [
      t.externalTicket,
      t.closeTime,
      t.symbol,
      t.side,
      t.volume,
      t.entryPrice,
      t.exitPrice,
      t.stopLoss ?? '',
      t.takeProfit ?? '',
      t.grossProfit,
      t.commission,
      t.swap,
      t.netProfit,
      t.holdingSeconds,
      t.riskRewardRatio ?? '',
      t.session,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `magnet_trades_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (tradeId: number) => {
    setDeletingId(tradeId);
    try {
      const resp = await authFetch(`/api/trades/${tradeId}`, { method: 'DELETE' });
      if (resp.ok) onRefresh();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#0e1116]">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[210px] flex-1 max-w-xs">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search symbol, ticket, setup, tag..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-white/[0.05]">
            {(['all', 'BUY', 'SELL'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSideFilter(s)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  sideFilter === s
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1a1f27] dark:text-white'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                {s === 'all' ? 'All Sides' : s}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-white/[0.05]">
            {(['all', 'win', 'loss'] as const).map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => setOutcomeFilter(o)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize cursor-pointer ${
                  outcomeFilter === o
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1a1f27] dark:text-white'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                {o === 'all' ? 'All Outcomes' : o === 'win' ? 'Winners' : 'Losers'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onOpenImportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={onOpenManualTrade}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-400 dark:text-zinc-950 cursor-pointer"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Log Trade
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white dark:border-white/[0.07] dark:bg-[#0e1116]">
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-xs text-slate-500 dark:text-zinc-500">
            No closed trades match the current filters. Connect MT5 or import a history report to populate your ledger.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-white/[0.07] dark:text-zinc-400">
                  <th className="py-3 pl-4 pr-3 font-medium">Close Date</th>
                  <th className="py-3 px-3 font-medium">Instrument</th>
                  <th className="py-3 px-3 font-medium">Side</th>
                  <th className="py-3 px-3 text-right font-medium">Lots</th>
                  <th className="py-3 px-3 text-right font-medium">Entry</th>
                  <th className="py-3 px-3 text-right font-medium">Exit</th>
                  <th className="py-3 px-3 text-right font-medium">SL / TP</th>
                  <th className="py-3 px-3 text-right font-medium">Comm</th>
                  <th className="py-3 px-3 text-right font-medium">Swap</th>
                  <th className="py-3 px-3 text-right font-medium">Duration</th>
                  <th className="py-3 px-3 text-right font-medium">R:R</th>
                  <th className="py-3 px-3 text-right font-medium">Net P&L</th>
                  <th className="py-3 pl-3 pr-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {filtered.map((t) => {
                  const stratId = t.journalEntry?.strategyId ?? t.strategyId;
                  const stratName = stratId ? strategyMap.get(stratId) : null;
                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]"
                    >
                      <td className="py-3 pl-4 pr-3 text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                        <div>{new Date(t.closeTime).toISOString().replace('T', ' ').slice(0, 16)}</div>
                        <div className="text-[10px] font-sans text-slate-400 dark:text-zinc-500">
                          {t.session} · #{t.externalTicket}
                          {t.isPartialClose ? ' · Partial' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        <div>{t.symbol}</div>
                        {stratName && (
                          <div className="text-[10px] font-sans font-normal text-slate-500 dark:text-zinc-400">
                            {stratName}
                          </div>
                        )}
                      </td>
                      <td
                        className={`py-3 px-3 font-semibold ${
                          t.side === 'BUY'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {t.side}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-700 dark:text-zinc-300">
                        {t.volume.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-700 dark:text-zinc-300">
                        {t.entryPrice}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-700 dark:text-zinc-300">
                        {t.exitPrice}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                        {t.stopLoss ?? '—'} / {t.takeProfit ?? '—'}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-500 dark:text-zinc-400">
                        {formatCurrency(t.commission, currency)}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-500 dark:text-zinc-400">
                        {formatCurrency(t.swap, currency)}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                        {formatDuration(t.holdingSeconds)}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600 dark:text-zinc-300">
                        {t.riskRewardRatio !== null ? `${t.riskRewardRatio.toFixed(2)}R` : '—'}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-bold whitespace-nowrap ${
                          t.netProfit >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrency(t.netProfit, currency, true)}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenJournal(t.id)}
                            title="Open journal entry"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 font-sans text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <BookOpen className="h-3 w-3" />
                            Journal
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === t.id}
                            onClick={() => handleDelete(t.id)}
                            title="Delete trade"
                            aria-label="Delete trade"
                            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
