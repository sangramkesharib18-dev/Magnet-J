import React, { useState } from 'react';
import { formatCurrency } from '../../lib/analytics';

interface EquityPoint {
  label: string;
  equity: number;
  cumulativePnl: number;
  date: string;
}

export const EquityCurveChart: React.FC<{
  data: EquityPoint[];
  currency: string;
  mode?: 'equity' | 'cumulative';
  height?: number;
}> = ({ data, currency, mode = 'equity', height = 230 }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (data.length <= 1) {
    return (
      <div className="flex h-[230px] items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-500 dark:border-white/10 dark:text-zinc-500">
        Import or close trades to plot your equity curve.
      </div>
    );
  }

  const width = 680;
  const padX = 18;
  const padY = 20;
  const values = data.map((d) => (mode === 'equity' ? d.equity : d.cumulativePnl));
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = Math.max(1, maxVal - minVal);

  const points = data.map((d, idx) => {
    const val = mode === 'equity' ? d.equity : d.cumulativePnl;
    const x = padX + (idx / Math.max(1, data.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (val - minVal) / span) * (height - padY * 2);
    return { x, y, val, ...d };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${points[0].x.toFixed(1)},${height - padY} ${polyline} ${points[
    points.length - 1
  ].x.toFixed(1)},${height - padY}`;

  const lastVal = values[values.length - 1];
  const firstVal = values[0];
  const isPositive = lastVal >= firstVal;
  const strokeColor = isPositive ? '#10b981' : '#f43f5e';
  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="relative">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="font-mono tabular-nums text-slate-600 dark:text-zinc-400">
          <span>{activePoint.date}</span>
          <span className="mx-1.5 text-slate-400">·</span>
          <span>{activePoint.label}</span>
        </div>
        <div className="flex items-center gap-3 font-mono tabular-nums">
          <span className="text-slate-900 dark:text-white font-semibold">
            {mode === 'equity' ? 'Equity: ' : 'Return: '}
            {formatCurrency(activePoint.val, currency, mode === 'cumulative')}
          </span>
          {mode === 'equity' && (
            <span
              className={
                activePoint.cumulativePnl >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }
            >
              {formatCurrency(activePoint.cumulativePnl, currency, true)}
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible select-none"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={`eqFill-${mode}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.26" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((ratio) => {
          const y = padY + ratio * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="currentColor"
              className="text-slate-200 dark:text-white/[0.06]"
              strokeDasharray="3 4"
            />
          );
        })}

        <polygon points={areaPath} fill={`url(#eqFill-${mode})`} />
        <polyline
          points={polyline}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {activePoint && (
          <>
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={padY}
              y2={height - padY}
              stroke="currentColor"
              className="text-slate-400/50 dark:text-zinc-500/50"
              strokeDasharray="2 3"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="4.5"
              fill={strokeColor}
              stroke="#090b0e"
              strokeWidth="1.5"
            />
          </>
        )}

        {points.map((p, idx) => {
          const slotW = (width - padX * 2) / Math.max(1, points.length);
          return (
            <rect
              key={`${p.label}-${idx}`}
              x={p.x - slotW / 2}
              y={0}
              width={Math.max(8, slotW)}
              height={height}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(idx)}
            />
          );
        })}
      </svg>
    </div>
  );
};

interface BarDatum {
  label: string;
  pnl: number;
  trades: number;
}

export const PnlBarChart: React.FC<{
  data: BarDatum[];
  currency: string;
  height?: number;
}> = ({ data, currency, height = 210 }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-[210px] items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-500 dark:border-white/10 dark:text-zinc-500">
        No closed trades for this period yet.
      </div>
    );
  }

  const maxAbs = Math.max(10, ...data.map((d) => Math.abs(d.pnl)));
  const active = hoverIdx !== null ? data[hoverIdx] : data[data.length - 1];

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs font-mono tabular-nums">
        <span className="text-slate-600 dark:text-zinc-400">
          {active.label} · {active.trades} trade{active.trades === 1 ? '' : 's'}
        </span>
        <span
          className={
            active.pnl >= 0
              ? 'font-semibold text-emerald-600 dark:text-emerald-400'
              : 'font-semibold text-rose-600 dark:text-rose-400'
          }
        >
          {formatCurrency(active.pnl, currency, true)}
        </span>
      </div>

      <div
        className="relative flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-3 dark:border-white/[0.06] dark:bg-black/20"
        style={{ height }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <div className="pointer-events-none absolute inset-x-3 top-1/2 h-px bg-slate-300/80 dark:bg-white/10" />
        {data.map((d, idx) => {
          const pct = Math.min(46, (Math.abs(d.pnl) / maxAbs) * 44);
          const positive = d.pnl >= 0;
          return (
            <div
              key={d.label}
              onMouseEnter={() => setHoverIdx(idx)}
              className="relative flex h-full flex-1 flex-col items-center justify-center group cursor-pointer"
            >
              {positive ? (
                <div
                  className="absolute bottom-1/2 w-full max-w-[26px] rounded-t-sm bg-emerald-500/85 transition-opacity group-hover:bg-emerald-400"
                  style={{ height: `${Math.max(3, pct)}%` }}
                />
              ) : (
                <div
                  className="absolute top-1/2 w-full max-w-[26px] rounded-b-sm bg-rose-500/85 transition-opacity group-hover:bg-rose-400"
                  style={{ height: `${Math.max(3, pct)}%` }}
                />
              )}
              <span className="mt-auto pt-1 text-[9px] font-mono text-slate-400 dark:text-zinc-500 truncate max-w-full">
                {data.length <= 12 ? d.label : idx % 3 === 0 ? d.label : ''}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
