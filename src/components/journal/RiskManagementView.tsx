import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import {
  formatCurrency,
  type ComputedMetrics,
  type OpenPositionData,
  type RiskSettingsData,
} from '../../lib/analytics';
import { authFetch } from '../../lib/firebase';

export const RiskManagementView: React.FC<{
  metrics: ComputedMetrics;
  openPositions: OpenPositionData[];
  riskSettings: RiskSettingsData;
  currency: string;
  onRefresh: () => void;
}> = ({ metrics, openPositions, riskSettings, currency, onRefresh }) => {
  const [dailyLossLimit, setDailyLossLimit] = useState(String(riskSettings.dailyLossLimit));
  const [weeklyLossLimit, setWeeklyLossLimit] = useState(String(riskSettings.weeklyLossLimit));
  const [maxDrawdownLimitPct, setMaxDrawdownLimitPct] = useState(
    String(riskSettings.maxDrawdownLimitPct),
  );
  const [maxRiskPerTradePct, setMaxRiskPerTradePct] = useState(
    String(riskSettings.maxRiskPerTradePct),
  );
  const [maxDailyTrades, setMaxDailyTrades] = useState(String(riskSettings.maxDailyTrades));
  const [maxLotSize, setMaxLotSize] = useState(String(riskSettings.maxLotSize));
  const [maxConsecutiveLosses, setMaxConsecutiveLosses] = useState(
    String(riskSettings.maxConsecutiveLosses),
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setDailyLossLimit(String(riskSettings.dailyLossLimit));
    setWeeklyLossLimit(String(riskSettings.weeklyLossLimit));
    setMaxDrawdownLimitPct(String(riskSettings.maxDrawdownLimitPct));
    setMaxRiskPerTradePct(String(riskSettings.maxRiskPerTradePct));
    setMaxDailyTrades(String(riskSettings.maxDailyTrades));
    setMaxLotSize(String(riskSettings.maxLotSize));
    setMaxConsecutiveLosses(String(riskSettings.maxConsecutiveLosses));
  }, [riskSettings]);

  const dailyDrawdown = metrics.todayPnl < 0 ? Math.abs(metrics.todayPnl) : 0;
  const weeklyDrawdown = metrics.weekPnl < 0 ? Math.abs(metrics.weekPnl) : 0;
  const maxOpenLot = openPositions.reduce((m, p) => Math.max(m, p.volume), 0);
  const riskPerTradePct =
    metrics.accountBalance > 0 && metrics.avgLoss > 0
      ? (metrics.avgLoss / metrics.accountBalance) * 100
      : 0;

  const warnings: string[] = [];
  if (dailyDrawdown > riskSettings.dailyLossLimit) {
    warnings.push(
      `Daily loss limit exceeded (${formatCurrency(dailyDrawdown, currency)} vs ${formatCurrency(riskSettings.dailyLossLimit, currency)} limit).`,
    );
  }
  if (weeklyDrawdown > riskSettings.weeklyLossLimit) {
    warnings.push(
      `Weekly loss limit exceeded (${formatCurrency(weeklyDrawdown, currency)} vs ${formatCurrency(riskSettings.weeklyLossLimit, currency)} limit).`,
    );
  }
  if (metrics.maxDrawdownPct > riskSettings.maxDrawdownLimitPct) {
    warnings.push(
      `Maximum drawdown (${metrics.maxDrawdownPct.toFixed(2)}%) exceeds configured ${riskSettings.maxDrawdownLimitPct}% ceiling.`,
    );
  }
  if (metrics.currentConsecutiveLosses >= riskSettings.maxConsecutiveLosses) {
    warnings.push(
      `Active losing streak (${metrics.currentConsecutiveLosses}) reached your ${riskSettings.maxConsecutiveLosses}-loss stop-trading threshold.`,
    );
  }
  if (metrics.todayTradesCount > riskSettings.maxDailyTrades) {
    warnings.push(
      `Today's trade count (${metrics.todayTradesCount}) exceeded your ${riskSettings.maxDailyTrades} daily trade limit.`,
    );
  }
  if (maxOpenLot > riskSettings.maxLotSize) {
    warnings.push(
      `Open position size (${maxOpenLot.toFixed(2)} lots) exceeds your ${riskSettings.maxLotSize.toFixed(2)} lot cap.`,
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const resp = await authFetch('/api/risk-settings', {
        method: 'PUT',
        body: JSON.stringify({
          dailyLossLimit: Number(dailyLossLimit),
          weeklyLossLimit: Number(weeklyLossLimit),
          maxDrawdownLimitPct: Number(maxDrawdownLimitPct),
          maxRiskPerTradePct: Number(maxRiskPerTradePct),
          maxDailyTrades: Number(maxDailyTrades),
          maxLotSize: Number(maxLotSize),
          maxConsecutiveLosses: Number(maxConsecutiveLosses),
        }),
      });
      if (resp.ok) {
        setSavedMsg('Risk limits saved');
        onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const statCards = [
    {
      label: 'Daily P&L',
      value: formatCurrency(metrics.todayPnl, currency, true),
      sub: `Limit: -${formatCurrency(riskSettings.dailyLossLimit, currency)}`,
    },
    {
      label: 'Daily Drawdown',
      value: formatCurrency(-dailyDrawdown, currency),
      sub: `${metrics.todayTradesCount} trades today`,
    },
    {
      label: 'Weekly Drawdown',
      value: formatCurrency(-weeklyDrawdown, currency),
      sub: `Limit: -${formatCurrency(riskSettings.weeklyLossLimit, currency)}`,
    },
    {
      label: 'Maximum Drawdown',
      value: `${formatCurrency(-metrics.maxDrawdown, currency)} (${metrics.maxDrawdownPct.toFixed(2)}%)`,
      sub: `Cap: ${riskSettings.maxDrawdownLimitPct}%`,
    },
    {
      label: 'Avg Risk / Trade',
      value: `${riskPerTradePct.toFixed(2)}%`,
      sub: `Cap: ${riskSettings.maxRiskPerTradePct}%`,
    },
    {
      label: 'Average Lot Size',
      value: `${metrics.avgLotSize.toFixed(2)} lots`,
      sub: `Max cap: ${riskSettings.maxLotSize.toFixed(2)} lots`,
    },
    {
      label: 'Total Live Exposure',
      value: `${metrics.totalExposureLots.toFixed(2)} lots`,
      sub: `${openPositions.length} open position(s)`,
    },
    {
      label: 'Risk-to-Reward',
      value: `1 : ${metrics.avgRiskReward.toFixed(2)}`,
      sub: `Consecutive losses: ${metrics.currentConsecutiveLosses} (max ${metrics.maxConsecutiveLosses})`,
    },
  ];

  return (
    <div className="space-y-5">
      {warnings.length > 0 ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/[0.08] p-4 dark:bg-rose-500/[0.1]">
          <div className="flex items-center gap-2 text-sm font-bold text-rose-600 dark:text-rose-400">
            <AlertTriangle className="h-4 w-4" />
            Risk Limit Breach Warning
          </div>
          <ul className="mt-2 space-y-1 text-xs text-rose-700 dark:text-rose-200">
            {warnings.map((w) => (
              <li key={w}>· {w}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4 flex items-center gap-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          All active account telemetry and realized losses are within your configured risk rules.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statCards.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#0e1116]"
          >
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">{item.label}</div>
            <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
              {item.value}
            </div>
            <div className="mt-1 font-mono text-[11px] text-slate-500 dark:text-zinc-500">
              {item.sub}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]"
      >
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Configure Risk Guardrails
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
          Real-time alerts trigger immediately whenever live exposure or closed losses breach these thresholds.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Daily Loss Limit ({currency})
            </label>
            <input
              type="number"
              step="10"
              value={dailyLossLimit}
              onChange={(e) => setDailyLossLimit(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Weekly Loss Limit ({currency})
            </label>
            <input
              type="number"
              step="10"
              value={weeklyLossLimit}
              onChange={(e) => setWeeklyLossLimit(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Max Drawdown (%)
            </label>
            <input
              type="number"
              step="0.5"
              value={maxDrawdownLimitPct}
              onChange={(e) => setMaxDrawdownLimitPct(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Max Risk Per Trade (%)
            </label>
            <input
              type="number"
              step="0.1"
              value={maxRiskPerTradePct}
              onChange={(e) => setMaxRiskPerTradePct(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Max Daily Trades
            </label>
            <input
              type="number"
              step="1"
              value={maxDailyTrades}
              onChange={(e) => setMaxDailyTrades(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Max Lot Size
            </label>
            <input
              type="number"
              step="0.1"
              value={maxLotSize}
              onChange={(e) => setMaxLotSize(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Max Consecutive Losses
            </label>
            <input
              type="number"
              step="1"
              value={maxConsecutiveLosses}
              onChange={(e) => setMaxConsecutiveLosses(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-xs text-emerald-600 dark:text-emerald-400">{savedMsg}</span>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-400 dark:text-zinc-950 cursor-pointer"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save Risk Settings
          </button>
        </div>
      </form>
    </div>
  );
};
