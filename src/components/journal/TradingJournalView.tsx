import React, { useEffect, useMemo, useState } from 'react';
import { ImagePlus, Plus, Trash2, Check, Loader2 } from 'lucide-react';
import {
  DEFAULT_JOURNAL_TAGS,
  formatCurrency,
  formatDuration,
  type TradeRecord,
  type TradingStrategyData,
} from '../../lib/analytics';
import { authFetch } from '../../lib/firebase';

export const TradingJournalView: React.FC<{
  trades: TradeRecord[];
  strategies: TradingStrategyData[];
  selectedTradeId: number | null;
  currency: string;
  onSelectTrade: (id: number) => void;
  onRefresh: () => void;
}> = ({ trades, strategies, selectedTradeId, currency, onSelectTrade, onRefresh }) => {
  const [filterText, setFilterText] = useState('');
  const [tagFilter, setTagFilter] = useState('all');

  const activeTrade = useMemo(() => {
    if (selectedTradeId) {
      const found = trades.find((t) => t.id === selectedTradeId);
      if (found) return found;
    }
    return trades[0] ?? null;
  }, [trades, selectedTradeId]);

  const [strategyId, setStrategyId] = useState<string>('');
  const [setup, setSetup] = useState('');
  const [entryReason, setEntryReason] = useState('');
  const [exitReason, setExitReason] = useState('');
  const [marketConditions, setMarketConditions] = useState('');
  const [emotionalState, setEmotionalState] = useState('');
  const [mistakesMade, setMistakesMade] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState('');
  const [rating, setRating] = useState<number>(4);
  const [followedPlan, setFollowedPlan] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const [newStrategyName, setNewStrategyName] = useState('');
  const [addingStrategy, setAddingStrategy] = useState(false);

  const [shotTimeframe, setShotTimeframe] = useState('M15');
  const [shotCaption, setShotCaption] = useState('');
  const [uploadingShot, setUploadingShot] = useState(false);

  useEffect(() => {
    if (!activeTrade) return;
    const j = activeTrade.journalEntry;
    setStrategyId(
      j?.strategyId ? String(j.strategyId) : activeTrade.strategyId ? String(activeTrade.strategyId) : '',
    );
    setSetup(j?.setup ?? '');
    setEntryReason(j?.entryReason ?? '');
    setExitReason(j?.exitReason ?? '');
    setMarketConditions(j?.marketConditions ?? '');
    setEmotionalState(j?.emotionalState ?? '');
    setMistakesMade(j?.mistakesMade ?? '');
    setLessonsLearned(j?.lessonsLearned ?? '');
    setNotes(j?.notes ?? '');
    setTags(Array.isArray(j?.tags) ? j.tags : []);
    setRating(j?.rating ?? 4);
    setFollowedPlan(j?.followedPlan ?? true);
    setSaveMessage('');
  }, [activeTrade?.id]);

  const filteredTrades = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return trades.filter((t) => {
      if (tagFilter !== 'all' && !(t.journalEntry?.tags ?? []).includes(tagFilter)) return false;
      if (!q) return true;
      return (
        t.symbol.toLowerCase().includes(q) ||
        t.externalTicket.toLowerCase().includes(q) ||
        (t.journalEntry?.setup ?? '').toLowerCase().includes(q)
      );
    });
  }, [trades, filterText, tagFilter]);

  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const handleAddCustomTag = () => {
    const clean = customTag.trim();
    if (!clean) return;
    if (!tags.includes(clean)) {
      setTags((prev) => [...prev, clean]);
    }
    setCustomTag('');
  };

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrade) return;
    setSaving(true);
    setSaveMessage('');
    try {
      const resp = await authFetch(`/api/journal/${activeTrade.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          strategyId: strategyId ? Number(strategyId) : null,
          setup,
          entryReason,
          exitReason,
          marketConditions,
          emotionalState,
          mistakesMade,
          lessonsLearned,
          notes,
          tags,
          rating,
          followedPlan,
        }),
      });
      if (resp.ok) {
        setSaveMessage('Saved to PostgreSQL');
        onRefresh();
      } else {
        setSaveMessage('Failed to save changes');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateStrategy = async () => {
    if (!newStrategyName.trim()) return;
    setAddingStrategy(true);
    try {
      const resp = await authFetch('/api/strategies', {
        method: 'POST',
        body: JSON.stringify({ name: newStrategyName.trim() }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as { strategy: TradingStrategyData };
        setStrategyId(String(data.strategy.id));
        setNewStrategyName('');
        onRefresh();
      }
    } finally {
      setAddingStrategy(false);
    }
  };

  const handleUploadScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeTrade) return;
    if (file.size > 1_800_000) {
      setSaveMessage('Screenshot must be under 1.8 MB.');
      return;
    }
    setUploadingShot(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const imageDataUrl = String(reader.result || '');
        const resp = await authFetch(`/api/journal/${activeTrade.id}/screenshots`, {
          method: 'POST',
          body: JSON.stringify({
            imageDataUrl,
            timeframe: shotTimeframe,
            caption: shotCaption,
          }),
        });
        if (resp.ok) {
          setShotCaption('');
          onRefresh();
        }
      } finally {
        setUploadingShot(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteShot = async (shotId: number) => {
    const resp = await authFetch(`/api/screenshots/${shotId}`, { method: 'DELETE' });
    if (resp.ok) onRefresh();
  };

  if (trades.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-white/[0.07] dark:bg-[#0e1116]">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Your Trading Journal is waiting for closed trades
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
          Every closed MT5 trade, CSV import, or manual execution appears here automatically for setup review, tagging, psychology notes, and chart screenshots.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left List of Closed Trades */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#0e1116] lg:col-span-4">
        <div className="space-y-2.5">
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter trades..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
          />
          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
          >
            <option value="all">All Tags</option>
            {DEFAULT_JOURNAL_TAGS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 max-h-[680px] space-y-1.5 overflow-y-auto pr-1">
          {filteredTrades.map((t) => {
            const selected = activeTrade?.id === t.id;
            const hasNotes = Boolean(
              t.journalEntry?.notes ||
                t.journalEntry?.setup ||
                (t.journalEntry?.tags && t.journalEntry.tags.length > 0),
            );
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTrade(t.id)}
                className={`w-full rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                  selected
                    ? 'border-emerald-500/50 bg-emerald-500/[0.06] dark:border-emerald-400/40 dark:bg-emerald-400/[0.08]'
                    : 'border-slate-200/80 hover:bg-slate-50 dark:border-white/[0.06] dark:hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {t.symbol} ·{' '}
                    <span
                      className={
                        t.side === 'BUY'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {t.side}
                    </span>
                  </span>
                  <span
                    className={`font-bold ${
                      t.netProfit >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatCurrency(t.netProfit, currency, true)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 font-mono tabular-nums">
                  <span>{new Date(t.closeTime).toISOString().slice(0, 10)}</span>
                  <span className="font-sans">
                    {hasNotes ? 'Reviewed' : 'Needs Review'} · {t.volume} lots
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Detailed Journal Editor */}
      {activeTrade && (
        <div className="space-y-5 lg:col-span-8">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-white/[0.06]">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                    {activeTrade.symbol}
                  </h2>
                  <span
                    className={`font-mono text-xs font-bold ${
                      activeTrade.side === 'BUY'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {activeTrade.side} {activeTrade.volume.toFixed(2)} lots
                  </span>
                  <span className="text-xs text-slate-400">·</span>
                  <span className="font-mono text-xs text-slate-500 dark:text-zinc-400">
                    #{activeTrade.externalTicket}
                  </span>
                </div>
                <div className="mt-1 font-mono text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                  Open {new Date(activeTrade.openTime).toISOString().replace('T', ' ').slice(0, 16)} · Close{' '}
                  {new Date(activeTrade.closeTime).toISOString().replace('T', ' ').slice(0, 16)} ·{' '}
                  {formatDuration(activeTrade.holdingSeconds)} · {activeTrade.session} Session
                </div>
              </div>

              <div className="text-right font-mono tabular-nums">
                <div
                  className={`text-xl font-bold ${
                    activeTrade.netProfit >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatCurrency(activeTrade.netProfit, currency, true)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Comm {formatCurrency(activeTrade.commission, currency)} · Swap{' '}
                  {formatCurrency(activeTrade.swap, currency)}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 font-mono text-xs tabular-nums sm:grid-cols-5">
              <div>
                <span className="text-slate-400 dark:text-zinc-500">Entry</span>
                <div className="font-semibold text-slate-900 dark:text-white">{activeTrade.entryPrice}</div>
              </div>
              <div>
                <span className="text-slate-400 dark:text-zinc-500">Exit</span>
                <div className="font-semibold text-slate-900 dark:text-white">{activeTrade.exitPrice}</div>
              </div>
              <div>
                <span className="text-slate-400 dark:text-zinc-500">Stop Loss</span>
                <div className="font-semibold text-slate-900 dark:text-white">{activeTrade.stopLoss ?? '—'}</div>
              </div>
              <div>
                <span className="text-slate-400 dark:text-zinc-500">Take Profit</span>
                <div className="font-semibold text-slate-900 dark:text-white">{activeTrade.takeProfit ?? '—'}</div>
              </div>
              <div>
                <span className="text-slate-400 dark:text-zinc-500">Realized R:R</span>
                <div className="font-semibold text-slate-900 dark:text-white">
                  {activeTrade.riskRewardRatio !== null ? `${activeTrade.riskRewardRatio.toFixed(2)}R` : '—'}
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveJournal} className="mt-6 space-y-4">
              {/* Strategy + Rating + Plan Compliance */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Trading Strategy
                  </label>
                  <select
                    value={strategyId}
                    onChange={(e) => setStrategyId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                  >
                    <option value="">Unassigned Strategy</option>
                    {strategies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <div className="mt-1.5 flex gap-1.5">
                    <input
                      type="text"
                      value={newStrategyName}
                      onChange={(e) => setNewStrategyName(e.target.value)}
                      placeholder="New strategy..."
                      className="flex-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={addingStrategy}
                      onClick={handleCreateStrategy}
                      className="rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-200 cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Trade Setup
                  </label>
                  <input
                    type="text"
                    value={setup}
                    onChange={(e) => setSetup(e.target.value)}
                    placeholder="e.g. H1 Order Block + M15 MSS"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                  />
                </div>

                <div className="flex flex-col justify-between">
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Execution Rating & Plan
                  </label>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className={`h-7 w-7 rounded-md text-xs font-mono font-bold cursor-pointer ${
                            rating >= star
                              ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-zinc-950'
                              : 'bg-slate-100 text-slate-500 dark:bg-white/[0.05] dark:text-zinc-400'
                          }`}
                        >
                          {star}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setFollowedPlan((p) => !p)}
                      className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium border cursor-pointer ${
                        followedPlan
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {followedPlan ? 'Followed Plan' : 'Rule Violation'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Editable Tags */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Setup & Playbook Tags
                </label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {Array.from(new Set([...DEFAULT_JOURNAL_TAGS, ...tags])).map((tag) => {
                    const active = tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-emerald-500 bg-emerald-600 text-white dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-[#090b0e] dark:text-zinc-300'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex max-w-xs gap-1.5">
                  <input
                    type="text"
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomTag();
                      }
                    }}
                    placeholder="Add custom tag..."
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomTag}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-white/10 dark:text-zinc-200 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Entry Reason
                  </label>
                  <textarea
                    rows={2}
                    value={entryReason}
                    onChange={(e) => setEntryReason(e.target.value)}
                    placeholder="Why did you trigger this entry?"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Exit Reason
                  </label>
                  <textarea
                    rows={2}
                    value={exitReason}
                    onChange={(e) => setExitReason(e.target.value)}
                    placeholder="Target hit, trailing stop, manual close..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Market Conditions
                  </label>
                  <input
                    type="text"
                    value={marketConditions}
                    onChange={(e) => setMarketConditions(e.target.value)}
                    placeholder="Trending, High Volatility, News, Range..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Emotional State
                  </label>
                  <input
                    type="text"
                    value={emotionalState}
                    onChange={(e) => setEmotionalState(e.target.value)}
                    placeholder="Calm, FOMO, Revenge, Confident, Hesitant..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Mistakes Made
                  </label>
                  <textarea
                    rows={2}
                    value={mistakesMade}
                    onChange={(e) => setMistakesMade(e.target.value)}
                    placeholder="Moved stop loss, oversized lot, early exit..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Lessons Learned
                  </label>
                  <textarea
                    rows={2}
                    value={lessonsLearned}
                    onChange={(e) => setLessonsLearned(e.target.value)}
                    placeholder="Key takeaway for the next session..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Personal Notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Detailed post-trade review..."
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-emerald-600 dark:text-emerald-400">
                  {saveMessage}
                </span>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950 cursor-pointer"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  Save Journal Entry
                </button>
              </div>
            </form>
          </div>

          {/* Trade Screenshots */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Chart Screenshots ({activeTrade.screenshots.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Attach TradingView or MT5 chart snapshots for visual review
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={shotTimeframe}
                  onChange={(e) => setShotTimeframe(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                >
                  {['M1', 'M5', 'M15', 'H1', 'H4', 'D1'].map((tf) => (
                    <option key={tf} value={tf}>
                      {tf}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={shotCaption}
                  onChange={(e) => setShotCaption(e.target.value)}
                  placeholder="Caption..."
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-zinc-200">
                  {uploadingShot ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5" />
                  )}
                  Upload Image
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleUploadScreenshot}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {activeTrade.screenshots.length > 0 && (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {activeTrade.screenshots.map((shot) => (
                  <div
                    key={shot.id}
                    className="overflow-hidden rounded-lg border border-slate-200 dark:border-white/10"
                  >
                    <img
                      src={shot.imageDataUrl}
                      alt={shot.caption || 'Trade chart screenshot'}
                      referrerPolicy="no-referrer"
                      className="h-48 w-full object-cover bg-black/30"
                    />
                    <div className="flex items-center justify-between px-3 py-2 text-xs">
                      <div className="text-slate-600 dark:text-zinc-300 truncate">
                        <span className="font-mono font-semibold">{shot.timeframe || 'Chart'}</span>
                        {shot.caption ? ` · ${shot.caption}` : ''}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteShot(shot.id)}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                        aria-label="Delete screenshot"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
