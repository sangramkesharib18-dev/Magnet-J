import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Plus } from 'lucide-react';

interface TradeRow {
  id: string;
  symbol: string;
  side: 'LONG' | 'SHORT';
  strategy: string;
  lots: string;
  pnl: number;
  time: string;
  entry: string;
  exit: string;
  session: string;
  note: string;
}

const INITIAL_TRADES: TradeRow[] = [
  {
    id: 't1',
    symbol: 'GBPJPY',
    side: 'LONG',
    strategy: 'Liquidity Sweep',
    lots: '0.05',
    pnl: 31.49,
    time: '12:46:52',
    entry: '193.420',
    exit: '193.980',
    session: 'London Open',
    note: 'Swept Asian session low, waited for 5m displacement candle before entry.',
  },
  {
    id: 't2',
    symbol: 'XAUUSD',
    side: 'SHORT',
    strategy: 'Order Block',
    lots: '0.05',
    pnl: 34.79,
    time: '12:46:50',
    entry: '2648.40',
    exit: '2641.45',
    session: 'New York',
    note: 'Clean 15m bearish order block tap with lower-timeframe break of structure.',
  },
  {
    id: 't3',
    symbol: 'EURUSD',
    side: 'SHORT',
    strategy: 'FVG Retest',
    lots: '0.01',
    pnl: -12.74,
    time: '12:46:48',
    entry: '1.05420',
    exit: '1.05548',
    session: 'London',
    note: 'Entered slightly early before 15m candle close; stopped above swing high.',
  },
  {
    id: 't4',
    symbol: 'GBPJPY',
    side: 'LONG',
    strategy: 'Order Block',
    lots: '0.02',
    pnl: -34.91,
    time: '12:46:45',
    entry: '193.110',
    exit: '192.840',
    session: 'Asia',
    note: 'Low-volume Asia chop; rule reminder: avoid GBP pairs prior to Frankfurt.',
  },
  {
    id: 't5',
    symbol: 'EURUSD',
    side: 'SHORT',
    strategy: 'Order Block',
    lots: '0.02',
    pnl: -39.73,
    time: '12:46:42',
    entry: '1.05680',
    exit: '1.05878',
    session: 'New York',
    note: 'Fought higher-timeframe trend ahead of US PMIs. Cut at hard stop.',
  },
  {
    id: 't6',
    symbol: 'GBPJPY',
    side: 'SHORT',
    strategy: 'Liquidity Sweep',
    lots: '0.02',
    pnl: 62.4,
    time: '12:46:40',
    entry: '194.250',
    exit: '193.610',
    session: 'London Close',
    note: 'Textbook liquidity sweep of prior day high with 3.1R runner exit.',
  },
];

const STEPS = [
  {
    num: 1,
    title: 'Create your account',
    desc: 'Sign up with your email or continue with Google.',
  },
  {
    num: 2,
    title: 'Link your broker',
    desc: 'Choose XM, Exness or Vantage and add your MT5 account number and server.',
  },
  {
    num: 3,
    title: 'Journal your trades',
    desc: 'Trades sync or import, then you see your stats and your rank.',
  },
];

export const StepsAndFeed: React.FC<{ onOpenAuth: (mode: 'signup' | 'login') => void }> = ({
  onOpenAuth,
}) => {
  const [activeStep, setActiveStep] = useState<number>(3);
  const [selectedBroker, setSelectedBroker] = useState<'XM' | 'Exness' | 'Vantage'>('Exness');

  const [trades, setTrades] = useState<TradeRow[]>(INITIAL_TRADES);
  const [expandedTradeId, setExpandedTradeId] = useState<string | null>(null);
  const [symbolFilter, setSymbolFilter] = useState<string>('ALL');
  const [showAddForm, setShowAddForm] = useState<boolean>(false);

  const [newSymbol, setNewSymbol] = useState<'XAUUSD' | 'GBPJPY' | 'EURUSD'>('XAUUSD');
  const [newSide, setNewSide] = useState<'LONG' | 'SHORT'>('LONG');
  const [newStrategy, setNewStrategy] = useState('Liquidity Sweep');
  const [newLots, setNewLots] = useState('0.03');
  const [newPnl, setNewPnl] = useState('48.50');

  const filteredTrades =
    symbolFilter === 'ALL'
      ? trades
      : trades.filter((t) => t.symbol === symbolFilter);

  const totalSamplePnl = filteredTrades.reduce((sum, t) => sum + t.pnl, 0);

  const handleAddSimulatedTrade = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPnl = parseFloat(newPnl);
    if (Number.isNaN(parsedPnl)) return;

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');

    const created: TradeRow = {
      id: `sim-${Date.now()}`,
      symbol: newSymbol,
      side: newSide,
      strategy: newStrategy,
      lots: newLots || '0.02',
      pnl: parsedPnl,
      time: `${hh}:${mm}:${ss}`,
      entry: newSymbol === 'XAUUSD' ? '2652.10' : newSymbol === 'GBPJPY' ? '194.100' : '1.05750',
      exit: newSymbol === 'XAUUSD' ? '2658.40' : newSymbol === 'GBPJPY' ? '194.450' : '1.05910',
      session: 'New York',
      note: 'Simulated journal entry added from live trade feed preview.',
    };

    setTrades((prev) => [created, ...prev]);
    setExpandedTradeId(created.id);
    setShowAddForm(false);
  };

  return (
    <>
      {/* Horizontal 3-Step Workflow + Interactive Stage */}
      <section id="how-it-works" className="border-t border-white/[0.06] py-20 md:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-emerald-400">
                ONBOARDING WORKFLOW
              </p>
              <h2 className="mt-2.5 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Up and running in three steps
              </h2>
            </div>
            <p className="text-sm text-zinc-400">
              Select a step below to preview how your account connects.
            </p>
          </div>

          {/* Horizontal 3-Step Rail */}
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {STEPS.map((step) => {
              const isActive = activeStep === step.num;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(step.num)}
                  className={`flex flex-col justify-between rounded-xl border p-5 text-left transition-all cursor-pointer ${
                    isActive
                      ? 'border-emerald-400/75 bg-[#10151b]'
                      : 'border-white/[0.08] bg-[#0d1014] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-bold ${
                        isActive
                          ? 'bg-emerald-400 text-zinc-950'
                          : 'border border-white/10 bg-white/[0.04] text-zinc-400'
                      }`}
                    >
                      {step.num}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      0{step.num} / 03
                    </span>
                  </div>
                  <div className="mt-4">
                    <div className="text-base font-bold text-white">{step.title}</div>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-400">{step.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Interactive Stage Below Rail */}
          <div className="mt-5 rounded-2xl border border-white/[0.08] bg-[#0d1014] p-6 sm:p-8">
            {activeStep === 1 && (
              <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div className="max-w-lg">
                  <div className="text-xs font-semibold tracking-[0.12em] text-emerald-400">
                    STEP 01 · ACCOUNT CREATION
                  </div>
                  <h3 className="mt-2 text-xl font-bold text-white">
                    Set up your trader profile in under 30 seconds
                  </h3>
                  <p className="mt-1.5 text-sm text-zinc-400">
                    Sign up with email or Google, pick your account currency, and choose your public leaderboard alias.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#080a0d] px-4 py-2.5 text-xs text-zinc-300">
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span>trader@magnetjournal.com</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup')}
                    className="rounded-lg bg-emerald-400 px-5 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-300 whitespace-nowrap cursor-pointer"
                  >
                    Open sign up
                  </button>
                </div>
              </div>
            )}

            {activeStep === 2 && (
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div className="max-w-md">
                  <div className="text-xs font-semibold tracking-[0.12em] text-emerald-400">
                    STEP 02 · READ-ONLY MT5 LINK
                  </div>
                  <h3 className="mt-2 text-xl font-bold text-white">
                    Choose your broker &amp; connect read-only
                  </h3>
                  <p className="mt-1.5 text-sm text-zinc-400">
                    Investor credentials allow read-only trade imports — Magnet Journal never touches execution.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {(['XM', 'Exness', 'Vantage'] as const).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setSelectedBroker(b)}
                      className={`rounded-lg border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        selectedBroker === b
                          ? 'border-emerald-400 bg-emerald-400/15 text-emerald-300'
                          : 'border-white/10 bg-[#080a0d] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                  <div className="rounded-lg border border-white/[0.07] bg-[#080a0d] px-4 py-2 font-mono text-xs text-zinc-300">
                    {selectedBroker}-MT5Real6 · #84920144
                  </div>
                </div>
              </div>
            )}

            {activeStep === 3 && (
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-sm">
                  <div className="text-xs font-semibold tracking-[0.12em] text-emerald-400">
                    STEP 03 · LIVE STATS &amp; RANKING
                  </div>
                  <h3 className="mt-2 text-xl font-bold text-white">
                    Watch your stats and rank update automatically
                  </h3>
                  <p className="mt-1.5 text-xs text-zinc-500">Sample numbers for illustration.</p>
                </div>

                <div className="grid flex-1 grid-cols-2 gap-3.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-white/[0.07] bg-[#080a0d] p-4">
                    <div className="text-[11px] font-medium text-zinc-400">NET P&amp;L</div>
                    <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-emerald-400">
                      +$184.20
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-[#080a0d] p-4">
                    <div className="text-[11px] font-medium text-zinc-400">WIN RATE</div>
                    <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-white">
                      54%
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-[#080a0d] p-4">
                    <div className="text-[11px] font-medium text-zinc-400">TRADES</div>
                    <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-white">
                      37
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-[#080a0d] p-4">
                    <div className="text-[11px] font-medium text-zinc-400">RANK</div>
                    <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-white">
                      #12
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Trade Review Feed */}
      <section id="trade-feed" className="border-t border-white/[0.06] py-20 md:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-emerald-400">
                EXECUTION AUDIT LOG
              </p>
              <h2 className="mt-2.5 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                See your trades the way you will review them
              </h2>
              <p className="mt-2 max-w-xl text-sm text-zinc-400">
                A simulated sample feed to show the layout. Click any trade to inspect entry/exit notes or log a simulated fill.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-4 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-400/20 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showAddForm ? 'Cancel' : 'Simulate trade'}</span>
            </button>
          </div>

          {/* Optional Simulated Trade Logger */}
          {showAddForm && (
            <form
              onSubmit={handleAddSimulatedTrade}
              className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-emerald-400/30 bg-[#0d1216] p-4 sm:grid-cols-6"
            >
              <select
                value={newSymbol}
                onChange={(e) => setNewSymbol(e.target.value as 'XAUUSD' | 'GBPJPY' | 'EURUSD')}
                aria-label="Symbol"
                className="rounded-lg border border-white/10 bg-[#080a0d] px-3 py-2 text-xs font-medium text-white focus:border-emerald-400 focus:outline-none"
              >
                <option value="XAUUSD">XAUUSD</option>
                <option value="GBPJPY">GBPJPY</option>
                <option value="EURUSD">EURUSD</option>
              </select>

              <select
                value={newSide}
                onChange={(e) => setNewSide(e.target.value as 'LONG' | 'SHORT')}
                aria-label="Side"
                className="rounded-lg border border-white/10 bg-[#080a0d] px-3 py-2 text-xs font-medium text-white focus:border-emerald-400 focus:outline-none"
              >
                <option value="LONG">LONG</option>
                <option value="SHORT">SHORT</option>
              </select>

              <select
                value={newStrategy}
                onChange={(e) => setNewStrategy(e.target.value)}
                aria-label="Strategy"
                className="rounded-lg border border-white/10 bg-[#080a0d] px-3 py-2 text-xs font-medium text-white focus:border-emerald-400 focus:outline-none"
              >
                <option value="Liquidity Sweep">Liquidity Sweep</option>
                <option value="Order Block">Order Block</option>
                <option value="FVG Retest">FVG Retest</option>
              </select>

              <input
                type="text"
                value={newLots}
                onChange={(e) => setNewLots(e.target.value)}
                placeholder="Lots (0.03)"
                aria-label="Lots"
                className="rounded-lg border border-white/10 bg-[#080a0d] px-3 py-2 font-mono text-xs text-white focus:border-emerald-400 focus:outline-none"
              />

              <input
                type="number"
                step="0.01"
                value={newPnl}
                onChange={(e) => setNewPnl(e.target.value)}
                placeholder="P&L ($)"
                aria-label="Profit or Loss"
                className="rounded-lg border border-white/10 bg-[#080a0d] px-3 py-2 font-mono text-xs text-white focus:border-emerald-400 focus:outline-none"
              />

              <button
                type="submit"
                className="rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-300 cursor-pointer"
              >
                Add to feed
              </button>
            </form>
          )}

          {/* Filter Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'GBPJPY', 'XAUUSD', 'EURUSD'] as const).map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setSymbolFilter(sym)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    symbolFilter === sym
                      ? 'bg-emerald-400 text-zinc-950 font-semibold'
                      : 'border border-white/10 bg-[#0d1014] text-zinc-400 hover:text-white'
                  }`}
                >
                  {sym === 'ALL' ? 'All symbols' : sym}
                </button>
              ))}
            </div>

            <div className="font-mono text-xs tabular-nums text-zinc-400">
              Sample P&amp;L{' '}
              <span className={totalSamplePnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {totalSamplePnl >= 0 ? '' : '-'}${Math.abs(totalSamplePnl).toFixed(2)}
              </span>{' '}
              · {filteredTrades.length} trades
            </div>
          </div>

          {/* Sample Feed Table */}
          <div className="mt-4 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d1014]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] font-semibold tracking-[0.12em] text-zinc-500">
                    <th className="px-6 py-3.5">SYMBOL</th>
                    <th className="px-4 py-3.5">SIDE</th>
                    <th className="px-4 py-3.5">STRATEGY</th>
                    <th className="px-4 py-3.5 text-right">LOTS</th>
                    <th className="px-4 py-3.5 text-right">P&amp;L</th>
                    <th className="px-6 py-3.5 text-right">TIME</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-sm">
                  {filteredTrades.map((trade) => {
                    const isExpanded = expandedTradeId === trade.id;
                    const isProfit = trade.pnl >= 0;
                    return (
                      <React.Fragment key={trade.id}>
                        <tr
                          onClick={() =>
                            setExpandedTradeId(isExpanded ? null : trade.id)
                          }
                          className="transition-colors hover:bg-white/[0.025] cursor-pointer"
                        >
                          <td className="px-6 py-4 font-semibold text-white">
                            <span className="inline-flex items-center gap-2">
                              {trade.symbol}
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5 text-zinc-500" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
                              )}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`inline-block rounded px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${
                                trade.side === 'LONG'
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : 'bg-rose-500/15 text-rose-400'
                              }`}
                            >
                              {trade.side}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-zinc-400">{trade.strategy}</td>
                          <td className="px-4 py-4 text-right font-mono tabular-nums text-zinc-200">
                            {trade.lots}
                          </td>
                          <td
                            className={`px-4 py-4 text-right font-mono font-medium tabular-nums ${
                              isProfit ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {isProfit
                              ? `$${trade.pnl.toFixed(2)}`
                              : `-$${Math.abs(trade.pnl).toFixed(2)}`}
                          </td>
                          <td className="px-6 py-4 text-right font-mono tabular-nums text-zinc-500">
                            {trade.time}
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-[#090b0e]">
                            <td colSpan={6} className="px-6 py-4 text-xs text-zinc-300">
                              <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="flex flex-wrap items-center gap-3 font-mono text-zinc-400">
                                  <span>Entry: {trade.entry}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>Exit: {trade.exit}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>Session: {trade.session}</span>
                                </div>
                                <span className="text-zinc-200">{trade.note}</span>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
