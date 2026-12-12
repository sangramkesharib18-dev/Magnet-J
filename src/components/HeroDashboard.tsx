import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { TraderProfile } from './AuthModal';

interface HeroDashboardProps {
  onOpenAuth: (mode: 'signup' | 'login') => void;
  currentUser: TraderProfile | null;
}

const EQUITY_POINTS = [
  { label: 'Nov 14', val: 145.0, x: 14, y: 128 },
  { label: 'Nov 17', val: 260.4, x: 64, y: 118 },
  { label: 'Nov 20', val: 380.2, x: 114, y: 109 },
  { label: 'Nov 23', val: 350.0, x: 164, y: 113 },
  { label: 'Nov 26', val: 585.8, x: 214, y: 94 },
  { label: 'Nov 29', val: 710.1, x: 264, y: 83 },
  { label: 'Dec 02', val: 675.4, x: 314, y: 88 },
  { label: 'Dec 05', val: 940.0, x: 364, y: 65 },
  { label: 'Dec 07', val: 1120.8, x: 414, y: 49 },
  { label: 'Dec 09', val: 1215.2, x: 464, y: 38 },
  { label: 'Dec 11', val: 1624.43, x: 514, y: 16 },
];

const MINI_CALENDAR = [
  { day: 'M', pnl: '+$142' },
  { day: 'T', pnl: '-$64' },
  { day: 'W', pnl: '+$88' },
  { day: 'T', pnl: '+$215' },
  { day: 'F', pnl: '+$42' },
];

const DAILY_LOG = [
  { session: 'London Open', symbol: 'XAUUSD', side: 'LONG', setup: 'Liquidity Sweep', pnl: '+$76.30', win: true },
  { session: 'New York', symbol: 'GBPJPY', side: 'SHORT', setup: 'Order Block', pnl: '+$42.10', win: true },
];

const CANDLESTICK_PATTERN = [
  { x: 30, wickTop: 340, wickBottom: 495, bodyTop: 375, bodyHeight: 74, bull: true },
  { x: 70, wickTop: 310, wickBottom: 440, bodyTop: 335, bodyHeight: 62, bull: true },
  { x: 110, wickTop: 330, wickBottom: 470, bodyTop: 355, bodyHeight: 58, bull: false },
  { x: 150, wickTop: 365, wickBottom: 520, bodyTop: 405, bodyHeight: 68, bull: false },
  { x: 190, wickTop: 355, wickBottom: 485, bodyTop: 382, bodyHeight: 54, bull: true },
  { x: 230, wickTop: 295, wickBottom: 430, bodyTop: 320, bodyHeight: 72, bull: true },
  { x: 270, wickTop: 260, wickBottom: 385, bodyTop: 288, bodyHeight: 56, bull: true },
  { x: 310, wickTop: 275, wickBottom: 410, bodyTop: 302, bodyHeight: 48, bull: false },
  { x: 350, wickTop: 230, wickBottom: 365, bodyTop: 256, bodyHeight: 70, bull: true },
  { x: 390, wickTop: 215, wickBottom: 340, bodyTop: 245, bodyHeight: 46, bull: false },
  { x: 430, wickTop: 245, wickBottom: 390, bodyTop: 278, bodyHeight: 62, bull: false },
  { x: 470, wickTop: 220, wickBottom: 350, bodyTop: 248, bodyHeight: 68, bull: true },
  { x: 510, wickTop: 185, wickBottom: 315, bodyTop: 210, bodyHeight: 58, bull: true },
  { x: 550, wickTop: 160, wickBottom: 290, bodyTop: 185, bodyHeight: 66, bull: true },
  { x: 590, wickTop: 175, wickBottom: 310, bodyTop: 204, bodyHeight: 52, bull: false },
  { x: 630, wickTop: 195, wickBottom: 345, bodyTop: 232, bodyHeight: 64, bull: false },
  { x: 670, wickTop: 180, wickBottom: 315, bodyTop: 212, bodyHeight: 54, bull: true },
  { x: 710, wickTop: 145, wickBottom: 275, bodyTop: 172, bodyHeight: 62, bull: true },
  { x: 750, wickTop: 120, wickBottom: 248, bodyTop: 148, bodyHeight: 64, bull: true },
  { x: 790, wickTop: 135, wickBottom: 265, bodyTop: 164, bodyHeight: 46, bull: false },
  { x: 830, wickTop: 105, wickBottom: 235, bodyTop: 132, bodyHeight: 62, bull: true },
  { x: 870, wickTop: 88, wickBottom: 210, bodyTop: 112, bodyHeight: 58, bull: true },
  { x: 910, wickTop: 115, wickBottom: 255, bodyTop: 144, bodyHeight: 66, bull: false },
  { x: 950, wickTop: 130, wickBottom: 278, bodyTop: 168, bodyHeight: 60, bull: false },
  { x: 990, wickTop: 110, wickBottom: 245, bodyTop: 140, bodyHeight: 58, bull: true },
  { x: 1030, wickTop: 85, wickBottom: 215, bodyTop: 110, bodyHeight: 64, bull: true },
  { x: 1070, wickTop: 65, wickBottom: 195, bodyTop: 92, bodyHeight: 60, bull: true },
  { x: 1110, wickTop: 82, wickBottom: 218, bodyTop: 114, bodyHeight: 48, bull: false },
  { x: 1150, wickTop: 55, wickBottom: 182, bodyTop: 84, bodyHeight: 58, bull: true },
  { x: 1190, wickTop: 42, wickBottom: 165, bodyTop: 68, bodyHeight: 56, bull: true },
  { x: 1230, wickTop: 60, wickBottom: 192, bodyTop: 92, bodyHeight: 54, bull: false },
  { x: 1270, wickTop: 44, wickBottom: 168, bodyTop: 72, bodyHeight: 58, bull: true },
  { x: 1310, wickTop: 30, wickBottom: 150, bodyTop: 54, bodyHeight: 60, bull: true },
  { x: 1350, wickTop: 46, wickBottom: 175, bodyTop: 76, bodyHeight: 46, bull: false },
  { x: 1390, wickTop: 25, wickBottom: 145, bodyTop: 50, bodyHeight: 56, bull: true },
];

export const HeroDashboard: React.FC<HeroDashboardProps> = ({ onOpenAuth, currentUser }) => {
  const [deckTab, setDeckTab] = useState<'overview' | 'calendar' | 'daily'>('overview');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const polylinePoints = EQUITY_POINTS.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints = `14,142 ${polylinePoints} 514,142`;
  const activePoint =
    hoveredIdx !== null ? EQUITY_POINTS[hoveredIdx] : EQUITY_POINTS[EQUITY_POINTS.length - 1];

  return (
    <section className="relative overflow-hidden border-b border-slate-200 dark:border-white/[0.06] emerald-radial pt-14 pb-16 md:pt-20 md:pb-20 transition-colors">
      {/* Subtle Candlestick Pattern Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.09] dark:opacity-[0.13]"
        style={{
          maskImage: 'radial-gradient(ellipse 85% 80% at 50% 50%, black 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 85% 80% at 50% 50%, black 35%, transparent 100%)',
        }}
      >
        <svg
          viewBox="0 0 1440 560"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          {CANDLESTICK_PATTERN.map((c, idx) => {
            const color = c.bull ? '#10b981' : '#f43f5e';
            return (
              <g key={idx}>
                <line
                  x1={c.x}
                  y1={c.wickTop}
                  x2={c.x}
                  y2={c.wickBottom}
                  stroke={color}
                  strokeWidth="1.5"
                />
                <rect
                  x={c.x - 6}
                  y={c.bodyTop}
                  width="12"
                  height={c.bodyHeight}
                  rx="2"
                  fill={color}
                />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="relative mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Editorial Column */}
          <div className="lg:col-span-5 text-left">
            <p className="text-xs font-semibold tracking-[0.12em] text-emerald-600 dark:text-emerald-400">
              Your Journal Trains You.
            </p>

            <h1 className="mt-4 text-balance text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl md:text-[46px] md:leading-[1.08]">
              Profit Is an Outcome.
              <br />
              Discipline Is the{' '}
              <span className="font-serif italic font-medium text-emerald-600 dark:text-emerald-400">
                Strategy
              </span>
            </h1>

            <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600 dark:text-zinc-400">
              Link your broker account, import your trades and see exactly what works: setups, sessions, symbols and habits.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300 whitespace-nowrap cursor-pointer"
              >
                <span>Get started free</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50 dark:border-white/12 dark:bg-[#111419] dark:text-zinc-200 dark:hover:border-white/25 dark:hover:text-white whitespace-nowrap cursor-pointer"
              >
                Sign in
              </button>
            </div>

            <div className="mt-8 border-t border-slate-200 dark:border-white/[0.07] pt-5 text-xs text-slate-500 dark:text-zinc-400">
              Connect your MetaTrader 5 accounts to the Journal
            </div>
          </div>

          {/* Right Interactive Command Deck Preview */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-[#0d1014]/95 dark:shadow-[0_24px_70px_rgba(0,0,0,0.75)] transition-colors">
              {/* Top Command Deck Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/[0.07] pb-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    Good evening, {currentUser?.name || 'Trader'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-zinc-500">
                    Preview with sample numbers
                  </div>
                </div>

                {/* Interactive Switcher */}
                <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-white/[0.07] dark:bg-[#080a0d]">
                  {([
                    { id: 'overview', label: 'Overview' },
                    { id: 'calendar', label: 'Weekly' },
                    { id: 'daily', label: 'Daily' },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDeckTab(tab.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        deckTab === tab.id
                          ? 'bg-emerald-600 text-white font-semibold dark:bg-emerald-400 dark:text-zinc-950'
                          : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3 KPI Strip */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/[0.06] dark:bg-[#12161c]">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    Net P&amp;L
                  </div>
                  <div className="mt-1.5 font-mono text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    +$1,284.50
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/[0.06] dark:bg-[#12161c]">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    Win Rate
                  </div>
                  <div className="mt-1.5 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                    58.4%
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/[0.06] dark:bg-[#12161c]">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    Profit Factor
                  </div>
                  <div className="mt-1.5 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                    1.92
                  </div>
                </div>
              </div>

              {/* Dynamic Tab Stage */}
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:p-5 dark:border-white/[0.06] dark:bg-[#080a0d]">
                {deckTab === 'overview' && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
                      <span className="text-[11px] sm:text-xs font-medium text-slate-600 dark:text-zinc-400">
                        Live Equity Curve · Scrub to inspect
                      </span>
                      <span className="font-mono text-[11px] sm:text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                        +${activePoint.val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        {hoveredIdx !== null ? ` (${activePoint.label})` : ''}
                      </span>
                    </div>

                    <div className="mt-3 h-32 sm:h-40 w-full">
                      <svg
                        viewBox="0 0 528 150"
                        className="h-full w-full overflow-visible text-slate-200 dark:text-white/[0.05]"
                        preserveAspectRatio="none"
                      >
                        <defs>
                          <linearGradient id="emeraldDeckArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        <line x1="0" y1="45" x2="528" y2="45" stroke="currentColor" strokeDasharray="3 4" />
                        <line x1="0" y1="95" x2="528" y2="95" stroke="currentColor" strokeDasharray="3 4" />

                        <polygon points={areaPoints} fill="url(#emeraldDeckArea)" />
                        <polyline
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={polylinePoints}
                        />
                        <circle cx={activePoint.x} cy={activePoint.y} r="6" fill="#10b981" fillOpacity="0.3" />
                        <circle cx={activePoint.x} cy={activePoint.y} r="3.2" fill="#10b981" stroke="#ffffff" strokeWidth="1.2" />

                        {EQUITY_POINTS.map((pt, idx) => (
                          <rect
                            key={pt.label}
                            x={pt.x - 20}
                            y={0}
                            width={40}
                            height={150}
                            fill="transparent"
                            className="cursor-crosshair"
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onMouseLeave={() => setHoveredIdx(null)}
                          />
                        ))}
                      </svg>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-white/[0.06] pt-3 text-[11px] sm:text-xs">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-slate-500 dark:text-zinc-400">
                        <span>Last trade:</span>
                        <span className="font-semibold text-slate-900 dark:text-white">XAUUSD</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">LONG</span>
                        <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                          +$42.10
                        </span>
                      </div>
                      <span className="font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
                        58% win rate
                      </span>
                    </div>
                  </>
                )}

                {deckTab === 'calendar' && (
                  <div className="py-1 sm:py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-600 dark:text-zinc-400">
                      <span>Current Week Snapshot</span>
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        Net +$423.00
                      </span>
                    </div>
                    <div className="mt-3 sm:mt-4 grid grid-cols-5 gap-1.5 sm:gap-2.5">
                      {MINI_CALENDAR.map((item, i) => {
                        const isNeg = item.pnl.startsWith('-');
                        return (
                          <div
                            key={i}
                            className={`rounded-lg sm:rounded-xl border px-1 py-2.5 sm:p-3.5 text-center ${
                              isNeg
                                ? 'border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10'
                                : 'border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                            }`}
                          >
                            <div className="text-[10px] sm:text-xs font-medium text-slate-600 dark:text-zinc-400">
                              {item.day}
                            </div>
                            <div
                              className={`mt-1.5 sm:mt-2 font-mono text-[11px] sm:text-sm font-bold tabular-nums whitespace-nowrap ${
                                isNeg
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {item.pnl}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="mt-3 sm:mt-4 text-[11px] sm:text-xs text-slate-500 dark:text-zinc-500">
                      Every closed trading day maps automatically with strategy notes and drawdown limits.
                    </p>
                  </div>
                )}

                {deckTab === 'daily' && (
                  <div className="py-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-600 dark:text-zinc-400">
                      <span>Today&apos;s Session · 2 trades</span>
                      <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                        Daily Net +$118.40
                      </span>
                    </div>

                    <div className="mt-3 space-y-2 sm:mt-3.5 sm:space-y-2.5">
                      {DAILY_LOG.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[11px] sm:items-center sm:px-4 sm:text-xs dark:border-white/[0.06] dark:bg-[#11151b]"
                        >
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 sm:gap-2.5">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {item.symbol}
                            </span>
                            <span
                              className={`font-medium ${
                                item.side === 'LONG'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {item.side}
                            </span>
                            <span className="text-slate-300 dark:text-zinc-500">·</span>
                            <span className="text-slate-600 dark:text-zinc-400">{item.session}</span>
                            <span className="hidden text-slate-300 dark:text-zinc-500 sm:inline">·</span>
                            <span className="text-slate-500 dark:text-zinc-400">{item.setup}</span>
                          </div>
                          <span
                            className={`shrink-0 font-mono font-semibold tabular-nums ${
                              item.win
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {item.pnl}
                          </span>
                        </div>
                      ))}
                    </div>

                    <p className="mt-3 sm:mt-4 text-[11px] sm:text-xs text-slate-500 dark:text-zinc-500">
                      Followed max 2-trade daily rule and locked in gains before NY afternoon chop.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
