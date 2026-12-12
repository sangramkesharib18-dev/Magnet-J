import React, { useState } from 'react';

type DayResult = {
  day: number;
  pnl: number;
  trades: number;
  note: string;
};

const INITIAL_CALENDAR_DAYS: DayResult[] = [
  { day: 1, pnl: 142.5, trades: 3, note: 'London open XAUUSD sweep' },
  { day: 2, pnl: -64.2, trades: 2, note: 'Choppy NY pre-CPI range' },
  { day: 3, pnl: 88.0, trades: 2, note: 'Clean EURUSD retest' },
  { day: 4, pnl: 215.4, trades: 4, note: 'GBPJPY momentum continuation' },
  { day: 5, pnl: 0, trades: 0, note: 'No setups matched criteria' },
  { day: 6, pnl: -48.5, trades: 1, note: 'Early stop on news spike' },
  { day: 7, pnl: 95.3, trades: 2, note: 'Asian low liquidity grab' },
  { day: 8, pnl: 112.0, trades: 3, note: 'Gold breakout retest' },
  { day: 9, pnl: 74.6, trades: 2, note: 'Order block reaction' },
  { day: 10, pnl: -52.1, trades: 2, note: 'Overtraded late session' },
  { day: 11, pnl: 0, trades: 0, note: 'Weekend desk review' },
  { day: 12, pnl: 64.0, trades: 1, note: 'Clean NY 9:30 reversal' },
  { day: 13, pnl: 51.2, trades: 2, note: 'Scaled out at 2R' },
  { day: 14, pnl: -39.0, trades: 1, note: 'Invalidated FVG entry' },
  { day: 15, pnl: 128.4, trades: 3, note: 'London trend follow' },
  { day: 16, pnl: 0, trades: 0, note: 'Skipped FOMC wait' },
  { day: 17, pnl: 44.0, trades: 1, note: 'EURUSD partial hold' },
  { day: 18, pnl: 62.5, trades: 2, note: 'Disciplined risk sizing' },
  { day: 19, pnl: -28.0, trades: 1, note: 'Stopped at breakeven' },
  { day: 20, pnl: 83.2, trades: 2, note: 'XAUUSD London high break' },
  { day: 21, pnl: 49.0, trades: 1, note: 'Quick scalp to VWAP' },
  { day: 22, pnl: 91.8, trades: 2, note: 'Liquidity sweep long' },
  { day: 23, pnl: 104.2, trades: 2, note: 'Clean structure shift' },
  { day: 24, pnl: -71.5, trades: 3, note: 'Chased breakout candle' },
  { day: 25, pnl: 58.0, trades: 1, note: 'NY session pullback' },
  { day: 26, pnl: -41.0, trades: 2, note: 'Cut loser early' },
  { day: 27, pnl: 37.5, trades: 1, note: 'Range fade' },
  { day: 28, pnl: 118.9, trades: 3, note: 'Best A+ setup of week' },
];

const REPORT_DATASETS = {
  weekday: [
    { label: 'Mon', pnl: 142.0, pct: 46 },
    { label: 'Tue', pnl: 98.4, pct: 32 },
    { label: 'Wed', pnl: 176.2, pct: 57 },
    { label: 'Thu', pnl: 118.5, pct: 39 },
    { label: 'Fri', pnl: 324.5, pct: 95 },
  ],
  strategy: [
    { label: 'Liq Sweep', pnl: 324.5, pct: 95 },
    { label: 'Order Blk', pnl: 212.4, pct: 64 },
    { label: 'FVG Retest', pnl: 148.0, pct: 45 },
    { label: 'BOS Cont.', pnl: 186.5, pct: 56 },
    { label: 'Range Fade', pnl: 74.2, pct: 24 },
  ],
  symbol: [
    { label: 'XAUUSD', pnl: 324.5, pct: 95 },
    { label: 'GBPJPY', pnl: 245.1, pct: 72 },
    { label: 'EURUSD', pnl: 164.8, pct: 50 },
    { label: 'NAS100', pnl: 112.0, pct: 36 },
    { label: 'GBPUSD', pnl: 88.4, pct: 28 },
  ],
};

const TIERS = [
  { name: 'Bronze', minPf: '1.10+', desc: 'Consistent logging over 20+ trades', color: 'text-amber-600' },
  { name: 'Silver', minPf: '1.35+', desc: 'Positive expectancy & < 5% max drawdown', color: 'text-zinc-300' },
  { name: 'Gold', minPf: '1.65+', desc: 'Your current tier (#12) · 58.4% WR', color: 'text-amber-400', current: true },
  { name: 'Platinum', minPf: '1.95+', desc: 'Top 5% risk-adjusted profit factor', color: 'text-sky-300' },
  { name: 'Diamond', minPf: '2.20+', desc: 'Top #1–#3 verified desk leaders', color: 'text-emerald-400' },
  { name: 'Heroic', minPf: '2.50+', desc: 'Elite consistency & multi-session discipline', color: 'text-rose-400' },
  { name: 'Grandmaster', minPf: '3.00+', desc: 'Apex verified expectancy & razor-tight risk', color: 'text-amber-300' },
];

const TOOLKIT_ITEMS = [
  {
    num: '01.',
    title: 'Session & hour heatmaps',
    description: 'Pinpoint whether London, New York, or Asia delivers your highest expectancy.',
  },
  {
    num: '02.',
    title: 'Setup & strategy tagging',
    description: 'Group fills by Liquidity Sweep, Order Block, or FVG Retest and prune weak setups.',
  },
  {
    num: '03.',
    title: 'Drawdown guardrails',
    description: 'Monitor losing streaks, daily risk exposure, and recovery factor automatically.',
  },
  {
    num: '04.',
    title: 'Chart notes & audit log',
    description: 'Attach pre-trade theses and post-trade reflections to every single closed position.',
  },
];

export const FeatureBento: React.FC = () => {
  const [labMode, setLabMode] = useState<'reports' | 'equity'>('reports');
  const [reportDimension, setReportDimension] = useState<'weekday' | 'strategy' | 'symbol'>('weekday');
  const [activeBarIdx, setActiveBarIdx] = useState<number>(4);
  const [selectedDay, setSelectedDay] = useState<DayResult>(INITIAL_CALENDAR_DAYS[3]);
  const [selectedTier, setSelectedTier] = useState<string>('Gold');

  const bars = REPORT_DATASETS[reportDimension];
  const safeBarIdx = activeBarIdx < bars.length ? activeBarIdx : 0;
  const activeTierObj = TIERS.find((t) => t.name === selectedTier) ?? TIERS[2];

  return (
    <section id="analytics" className="py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-6">
        {/* Editorial Section Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-emerald-400">
              ANALYTICS WORKSPACE
            </p>
            <h2 className="mt-2.5 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Everything you trade,{' '}
              <span className="font-serif italic font-medium text-emerald-400">
                visualised
              </span>
            </h2>
          </div>
          <p className="max-w-sm text-sm text-zinc-400">
            Real tools you will open every day. Interact with any panel below using sample account data.
          </p>
        </div>

        {/* 12-Col Asymmetric Explorer Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Panel 1 (7 cols): Edge Reports & Equity Curve Dual Lab */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0d1014] p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {labMode === 'reports' ? 'Reports that show your edge' : 'Equity curve & drawdown'}
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {labMode === 'reports'
                    ? 'P&L by hour, weekday, symbol and strategy.'
                    : 'Watch your account grow and see every drawdown clearly.'}
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-[#080a0d] p-1">
                <button
                  type="button"
                  onClick={() => setLabMode('reports')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    labMode === 'reports'
                      ? 'bg-emerald-400 text-zinc-950 font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Edge Reports
                </button>
                <button
                  type="button"
                  onClick={() => setLabMode('equity')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    labMode === 'equity'
                      ? 'bg-emerald-400 text-zinc-950 font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Equity Curve
                </button>
              </div>
            </div>

            {labMode === 'reports' ? (
              <div className="mt-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {(['weekday', 'strategy', 'symbol'] as const).map((dim) => (
                      <button
                        key={dim}
                        type="button"
                        onClick={() => {
                          setReportDimension(dim);
                          setActiveBarIdx(dim === 'weekday' ? 4 : 0);
                        }}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                          reportDimension === dim
                            ? 'bg-white/10 text-white'
                            : 'text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        By {dim}
                      </button>
                    ))}
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-emerald-400">
                    Peak +${bars[safeBarIdx].pnl.toFixed(2)}
                  </span>
                </div>

                <div className="mt-6 flex h-44 items-end justify-between gap-3 rounded-xl border border-white/[0.05] bg-[#080a0d] px-6 pt-8 pb-4">
                  {bars.map((bar, idx) => {
                    const isActive = safeBarIdx === idx;
                    return (
                      <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
                        <div className="relative flex w-full justify-center">
                          {isActive && (
                            <span className="absolute -top-7 font-mono text-[11px] font-semibold tabular-nums text-emerald-300 whitespace-nowrap">
                              +${bar.pnl.toFixed(2)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setActiveBarIdx(idx)}
                            onMouseEnter={() => setActiveBarIdx(idx)}
                            style={{ height: `${Math.round(bar.pct * 1.15)}px` }}
                            aria-label={`${bar.label} +$${bar.pnl.toFixed(2)}`}
                            className={`w-full max-w-[44px] rounded-t-md transition-all cursor-pointer ${
                              isActive
                                ? 'bg-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.4)]'
                                : 'bg-white/10 hover:bg-white/20'
                            }`}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-zinc-400 whitespace-nowrap">
                          {bar.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-white/[0.05] bg-[#080a0d] p-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Cumulative Growth vs Max Drawdown (-2.4%)</span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-400">
                    +$1,624.43
                  </span>
                </div>
                <svg viewBox="0 0 440 140" className="mt-4 h-36 w-full overflow-visible">
                  <defs>
                    <linearGradient id="eqCurveFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <polygon
                    points="8,132 8,116 68,96 122,106 184,74 242,58 296,68 358,34 432,18 432,132"
                    fill="url(#eqCurveFill)"
                  />
                  <polyline
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points="8,116 68,96 122,106 184,74 242,58 296,68 358,34 432,18"
                  />
                  <circle cx="432" cy="18" r="4" fill="#ffffff" />
                </svg>
              </div>
            )}
          </div>

          {/* Panel 2 (5 cols): Interactive Calendar Journal */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0d1014] p-6 lg:col-span-5">
            <div>
              <h3 className="text-lg font-bold text-white">Calendar journal</h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                Every day colored by result, with notes for what you saw.
              </p>

              <div className="mt-5 grid grid-cols-7 gap-2">
                {INITIAL_CALENDAR_DAYS.map((item) => {
                  const isWin = item.pnl > 0;
                  const isLoss = item.pnl < 0;
                  const isSelected = selectedDay.day === item.day;
                  let cls = 'border-white/[0.06] bg-[#14181f] text-zinc-500';
                  if (isWin) {
                    cls = 'border-emerald-500/35 bg-emerald-500/20 text-emerald-300';
                  } else if (isLoss) {
                    cls = 'border-rose-500/35 bg-rose-500/20 text-rose-300';
                  }

                  return (
                    <button
                      key={item.day}
                      type="button"
                      onClick={() => setSelectedDay(item)}
                      className={`flex h-9 items-center justify-center rounded-lg border font-mono text-xs font-medium tabular-nums transition-transform hover:scale-105 cursor-pointer ${cls} ${
                        isSelected ? 'ring-2 ring-white' : ''
                      }`}
                    >
                      {item.day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-white/[0.06] bg-[#080a0d] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-300">
                  Day {selectedDay.day} · {selectedDay.trades} {selectedDay.trades === 1 ? 'trade' : 'trades'}
                </span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    selectedDay.pnl > 0
                      ? 'text-emerald-400'
                      : selectedDay.pnl < 0
                        ? 'text-rose-400'
                        : 'text-zinc-400'
                  }`}
                >
                  {selectedDay.pnl >= 0 ? '+' : '-'}${Math.abs(selectedDay.pnl).toFixed(2)}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-zinc-400">{selectedDay.note}</p>
            </div>
          </div>

          {/* Panel 4 (12 cols): Tiered Leaderboard Progression */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0d1014] p-6 lg:col-span-12">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-white">Leaderboard and tiers</h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Your rank among traders, from Bronze to Grandmaster.
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-amber-400">
                  Current Rank: #12 Gold
                </span>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {TIERS.map((tier) => {
                  const isSelected = selectedTier === tier.name;
                  return (
                    <button
                      key={tier.name}
                      type="button"
                      onClick={() => setSelectedTier(tier.name)}
                      className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-emerald-400/70 bg-[#131920]'
                          : 'border-white/[0.07] bg-[#080a0d] hover:border-white/20'
                      }`}
                    >
                      <div className={`text-xs font-bold ${tier.color}`}>{tier.name}</div>
                      <div className="mt-1 font-mono text-[11px] tabular-nums text-zinc-400">
                        PF {tier.minPf}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#080a0d] px-4 py-3.5 text-xs">
              <span className="text-zinc-300">
                <strong className={activeTierObj.color}>{activeTierObj.name} Tier:</strong>{' '}
                {activeTierObj.desc}
              </span>
              <span className="font-mono text-zinc-400">Top ranks: #1 · #2 · #3</span>
            </div>
          </div>
        </div>

        {/* Rest of the Toolkit - Clean 4-Column Architectural Strip */}
        <div className="mt-14 border-t border-white/[0.07] pt-12">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <h3 className="text-2xl font-bold tracking-tight text-white">
              And the rest of the toolkit
            </h3>
            <p className="text-sm text-zinc-400">
              Everything you need to turn a trade log into better decisions.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TOOLKIT_ITEMS.map((item) => (
              <div
                key={item.num}
                className="border-t border-white/[0.08] pt-4"
              >
                <div className="font-mono text-xs font-semibold text-emerald-400">
                  {item.num}
                </div>
                <h4 className="mt-2 text-base font-bold text-white">{item.title}</h4>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
