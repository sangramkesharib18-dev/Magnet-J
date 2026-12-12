import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import { formatCurrency, type ComputedMetrics } from '../../lib/analytics';

export const CalendarView: React.FC<{
  metrics: ComputedMetrics;
  currency: string;
  onOpenJournal: (tradeId: number) => void;
}> = ({ metrics, currency, onOpenJournal }) => {
  const [cursor, setCursor] = useState(() => {
    const dates = Object.keys(metrics.dailyMap).sort();
    const latest = dates[dates.length - 1];
    if (latest) {
      const [y, m] = latest.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1, 1));
    }
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  });

  const [selectedDate, setSelectedDate] = useState<string | null>(() => {
    const dates = Object.keys(metrics.dailyMap).sort();
    return dates[dates.length - 1] ?? null;
  });

  const year = cursor.getUTCFullYear();
  const month = cursor.getUTCMonth();

  const calendarCells = useMemo(() => {
    const firstDay = new Date(Date.UTC(year, month, 1));
    const startWeekday = (firstDay.getUTCDay() + 6) % 7; // Mon = 0
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    const cells: { dateKey: string | null; dayNum: number | null }[] = [];
    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({ dateKey: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ dateKey: `${year}-${mm}-${dd}`, dayNum: d });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ dateKey: null, dayNum: null });
    }
    return cells;
  }, [year, month]);

  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthSummary = useMemo(() => {
    let pnl = 0;
    let trades = 0;
    let greenDays = 0;
    let redDays = 0;
    for (const [key, day] of Object.entries(metrics.dailyMap)) {
      if (key.startsWith(monthPrefix)) {
        pnl += day.pnl;
        trades += day.count;
        if (day.pnl > 0) greenDays += 1;
        if (day.pnl < 0) redDays += 1;
      }
    }
    return { pnl, trades, greenDays, redDays };
  }, [metrics.dailyMap, monthPrefix]);

  const monthLabel = cursor.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const selectedDayData = selectedDate ? metrics.dailyMap[selectedDate] : null;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCursor(new Date(Date.UTC(year, month - 1, 1)))}
              aria-label="Previous month"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="text-base font-bold text-slate-900 dark:text-white min-w-[150px] text-center">
              {monthLabel}
            </h2>
            <button
              type="button"
              onClick={() => setCursor(new Date(Date.UTC(year, month + 1, 1)))}
              aria-label="Next month"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
            <span className="text-slate-500 dark:text-zinc-400">
              {monthSummary.trades} trades · {monthSummary.greenDays}W / {monthSummary.redDays}L days
            </span>
            <span
              className={`font-bold ${
                monthSummary.pnl >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(monthSummary.pnl, currency, true)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-medium text-slate-500 dark:text-zinc-400 pb-2">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {calendarCells.map((cell, idx) => {
            if (!cell.dateKey || !cell.dayNum) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="min-h-[82px] rounded-lg border border-transparent bg-slate-50/40 dark:bg-white/[0.01]"
                />
              );
            }
            const day = metrics.dailyMap[cell.dateKey];
            const isSelected = selectedDate === cell.dateKey;
            const toneClass = !day
              ? 'border-slate-200/70 bg-slate-50/60 dark:border-white/[0.05] dark:bg-white/[0.02]'
              : day.pnl > 0
                ? 'border-emerald-500/35 bg-emerald-500/[0.09] dark:border-emerald-400/30 dark:bg-emerald-500/[0.12]'
                : day.pnl < 0
                  ? 'border-rose-500/35 bg-rose-500/[0.09] dark:border-rose-400/30 dark:bg-rose-500/[0.12]'
                  : 'border-slate-300 bg-slate-100 dark:border-white/15 dark:bg-white/[0.05]';

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => setSelectedDate(cell.dateKey)}
                className={`min-h-[82px] rounded-lg border p-2 text-left transition-all cursor-pointer ${toneClass} ${
                  isSelected ? 'ring-2 ring-emerald-500 dark:ring-emerald-400' : ''
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                  <span className="font-semibold text-slate-700 dark:text-zinc-300">
                    {cell.dayNum}
                  </span>
                  {day && (
                    <span className="text-[10px] text-slate-500 dark:text-zinc-400">
                      {day.count}t
                    </span>
                  )}
                </div>

                {day && (
                  <div className="mt-2 font-mono tabular-nums">
                    <div
                      className={`text-xs font-bold truncate ${
                        day.pnl >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatCurrency(day.pnl, currency, true)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500 dark:text-zinc-400">
                      {day.wins}W · {day.losses}L
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Trades */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {selectedDate ? `Trades on ${selectedDate}` : 'Select a trading day'}
          </h3>
          {selectedDayData && (
            <span
              className={`font-mono text-sm font-bold tabular-nums ${
                selectedDayData.pnl >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(selectedDayData.pnl, currency, true)}
            </span>
          )}
        </div>

        {!selectedDayData ? (
          <p className="text-xs text-slate-500 dark:text-zinc-500">
            Click any highlighted calendar day to inspect all executions taken on that date.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-white/[0.07] dark:text-zinc-400">
                  <th className="py-2 font-medium">Ticket</th>
                  <th className="py-2 font-medium">Symbol</th>
                  <th className="py-2 font-medium">Side</th>
                  <th className="py-2 text-right font-medium">Lots</th>
                  <th className="py-2 text-right font-medium">Entry → Exit</th>
                  <th className="py-2 text-right font-medium">Net P&L</th>
                  <th className="py-2 text-right font-medium">Journal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {selectedDayData.trades.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 text-slate-500 dark:text-zinc-400">#{t.externalTicket}</td>
                    <td className="py-2.5 font-semibold text-slate-900 dark:text-white">{t.symbol}</td>
                    <td
                      className={`py-2.5 font-semibold ${
                        t.side === 'BUY'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {t.side}
                    </td>
                    <td className="py-2.5 text-right">{t.volume.toFixed(2)}</td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-zinc-300">
                      {t.entryPrice} → {t.exitPrice}
                    </td>
                    <td
                      className={`py-2.5 text-right font-bold ${
                        t.netProfit >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatCurrency(t.netProfit, currency, true)}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenJournal(t.id)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 font-sans text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-200 cursor-pointer"
                      >
                        <BookOpen className="h-3 w-3" />
                        Open
                      </button>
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
