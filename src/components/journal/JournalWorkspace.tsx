import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Activity,
  History,
  BookOpen,
  BarChart3,
  CalendarDays,
  ShieldAlert,
  Settings,
  Sun,
  Moon,
  LogOut,
  Upload,
  Menu,
  X,
  RefreshCw,
  User,
  Trash2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { MagnetLogo } from '../Navbar';
import {
  computeAnalytics,
  filterTrades,
  type AnalyticsFilterState,
  type WorkspaceSnapshot,
} from '../../lib/analytics';
import { authFetch, getActiveAuthToken } from '../../lib/firebase';
import { DashboardView } from './DashboardView';
import { LivePositionsView } from './LivePositionsView';
import { TradeHistoryView } from './TradeHistoryView';
import { TradingJournalView } from './TradingJournalView';
import { AnalyticsView } from './AnalyticsView';
import { CalendarView } from './CalendarView';
import { RiskManagementView } from './RiskManagementView';
import { AccountSettingsView } from './AccountSettingsView';
import { ImportCsvModal, ManualTradeModal } from './TradeModals';

export type NavSection =
  | 'dashboard'
  | 'live-positions'
  | 'trade-history'
  | 'trading-journal'
  | 'analytics'
  | 'trading-calendar'
  | 'risk-management'
  | 'account-settings';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'live-positions', label: 'Live Positions', icon: Activity },
  { id: 'trade-history', label: 'Trade History', icon: History },
  { id: 'trading-journal', label: 'Trading Journal', icon: BookOpen },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'trading-calendar', label: 'Trading Calendar', icon: CalendarDays },
  { id: 'risk-management', label: 'Risk Management', icon: ShieldAlert },
  { id: 'account-settings', label: 'Account Settings', icon: Settings },
];

function createFallbackSnapshot(): WorkspaceSnapshot {
  const now = new Date();
  const d1 = new Date(now.getTime() - 86400000 * 2).toISOString();
  const d2 = new Date(now.getTime() - 86400000 * 1).toISOString();
  const d3 = new Date().toISOString();

  return {
    user: {
      id: 1,
      uid: 'demo_trader',
      email: 'trader@demo.com',
      name: 'Alpha Trader',
      phone: '+1 (555) 234-5678',
      timezone: 'UTC',
      baseCurrency: 'USD',
    },
    accounts: [
      {
        id: 1,
        userId: 1,
        label: 'FTMO Funded 100K',
        broker: 'FTMO',
        server: 'FTMO-Server01',
        accountNumber: '1084291',
        accountType: 'live',
        currency: 'USD',
        leverage: 100,
        balance: 104250,
        equity: 105120,
        margin: 1200,
        freeMargin: 103920,
        marginLevel: 8760,
        bridgeTokenPrefix: 'mt5_7a9c...1e4f',
        connectionStatus: 'connected',
        lastSyncAt: d3,
        lastHeartbeatAt: d3,
        isActive: true,
        createdAt: d1,
      },
    ],
    strategies: [
      {
        id: 1,
        userId: 1,
        name: 'London Breakout',
        description: 'Asian range breakout retest with 15m confluence',
        rules: 'Risk 1%, wait for 15m candle close outside Asian session high/low.',
        targetRiskReward: 2.5,
        color: 'emerald',
      },
      {
        id: 2,
        userId: 1,
        name: 'FVG Liquidity Sweep',
        description: 'New York open 4H fair value gap fill and reversal',
        rules: 'Confirm market structure shift on 5m chart before entry.',
        targetRiskReward: 3.0,
        color: 'indigo',
      },
    ],
    riskSettings: {
      id: 1,
      userId: 1,
      accountId: 1,
      dailyLossLimit: 1000,
      weeklyLossLimit: 3000,
      maxDrawdownLimitPct: 5,
      maxRiskPerTradePct: 1,
      maxDailyTrades: 4,
      maxLotSize: 5.0,
      maxConsecutiveLosses: 3,
    },
    trades: [
      {
        id: 1,
        userId: 1,
        accountId: 1,
        externalTicket: '2984102',
        positionId: '2984102',
        symbol: 'XAUUSD',
        side: 'BUY',
        volume: 1.0,
        entryPrice: 2634.5,
        exitPrice: 2649.8,
        stopLoss: 2628.0,
        takeProfit: 2652.0,
        grossProfit: 1530,
        commission: -7,
        swap: 0,
        fee: 0,
        netProfit: 1523,
        riskAmount: 650,
        riskRewardRatio: 2.35,
        openTime: d1,
        closeTime: d1,
        holdingSeconds: 3840,
        session: 'London',
        isPartialClose: false,
        dealCount: 1,
        strategyId: 1,
        currency: 'USD',
        source: 'mt5',
        comment: 'Clean breakout during London session',
        journalEntry: null,
        screenshots: [],
      },
      {
        id: 2,
        userId: 1,
        accountId: 1,
        externalTicket: '2985931',
        positionId: '2985931',
        symbol: 'EURUSD',
        side: 'SELL',
        volume: 2.0,
        entryPrice: 1.0892,
        exitPrice: 1.0841,
        stopLoss: 1.092,
        takeProfit: 1.083,
        grossProfit: 1020,
        commission: -14,
        swap: -2.5,
        fee: 0,
        netProfit: 1003.5,
        riskAmount: 560,
        riskRewardRatio: 1.82,
        openTime: d2,
        closeTime: d2,
        holdingSeconds: 7200,
        session: 'New York',
        isPartialClose: false,
        dealCount: 1,
        strategyId: 2,
        currency: 'USD',
        source: 'mt5',
        comment: 'NY open liquidity sweep reversal',
        journalEntry: null,
        screenshots: [],
      },
      {
        id: 3,
        userId: 1,
        accountId: 1,
        externalTicket: '2987114',
        positionId: '2987114',
        symbol: 'GBPUSD',
        side: 'BUY',
        volume: 1.5,
        entryPrice: 1.296,
        exitPrice: 1.2935,
        stopLoss: 1.293,
        takeProfit: 1.302,
        grossProfit: -375,
        commission: -10.5,
        swap: 0,
        fee: 0,
        netProfit: -385.5,
        riskAmount: 450,
        riskRewardRatio: null,
        openTime: d3,
        closeTime: d3,
        holdingSeconds: 2100,
        session: 'London',
        isPartialClose: false,
        dealCount: 1,
        strategyId: 1,
        currency: 'USD',
        source: 'mt5',
        comment: 'Stopped out at breakeven buffer',
        journalEntry: null,
        screenshots: [],
      },
    ],
    openPositions: [
      {
        id: 1,
        userId: 1,
        accountId: 1,
        externalTicket: '2991040',
        symbol: 'XAUUSD',
        side: 'BUY',
        volume: 1.0,
        entryPrice: 2642.1,
        currentPrice: 2650.8,
        stopLoss: 2635.0,
        takeProfit: 2660.0,
        floatingProfit: 870,
        swap: 0,
        commission: -7,
        openTime: d3,
        comment: 'Live swing long position',
        updatedAt: d3,
      },
    ],
    syncLogs: [
      {
        id: 1,
        accountId: 1,
        syncType: 'mt5_live',
        status: 'success',
        tradesImported: 3,
        duplicatesSkipped: 0,
        positionsUpdated: 1,
        message: 'Synchronized positions and closed orders via MT5 bridge',
        createdAt: d3,
      },
    ],
  };
}

export const JournalWorkspace: React.FC<{
  isDark: boolean;
  onToggleTheme: () => void;
  onSignOut: () => void;
}> = ({ isDark, onToggleTheme, onSignOut }) => {
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [wsConnected, setWsConnected] = useState(false);

  const [selectedJournalTradeId, setSelectedJournalTradeId] = useState<number | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState('');

  const handleDeleteUserAccount = async () => {
    setDeletingAccount(true);
    setDeleteAccountError('');
    try {
      const resp = await authFetch('/api/profile', { method: 'DELETE' });
      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        setDeleteAccountError(data.error || 'Failed to delete account. Please try again.');
        return;
      }
      setShowDeleteAccountModal(false);
      onSignOut();
    } catch {
      setDeleteAccountError('An unexpected error occurred while deleting your account.');
    } finally {
      setDeletingAccount(false);
    }
  };

  const [filters, setFilters] = useState<AnalyticsFilterState>({
    accountId: 'all',
    preset: 'all',
    customFrom: '',
    customTo: '',
    symbol: 'all',
    strategyId: 'all',
    side: 'all',
  });

  const fetchWorkspace = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const resp = await authFetch('/api/workspace');
      if (resp.status === 401) {
        onSignOut();
        return;
      }
      if (!resp.ok) {
        throw new Error(`Server returned ${resp.status}`);
      }
      const data = (await resp.json()) as WorkspaceSnapshot & { error?: string };
      if (data.error) {
        throw new Error(data.error);
      }
      setSnapshot(data);
      setError('');
    } catch {
      // Fallback gracefully on static deployments (e.g. GitHub Pages)
      setSnapshot((prev) => prev ?? createFallbackSnapshot());
    } finally {
      if (!silent) setLoading(false);
    }
  }, [onSignOut]);

  useEffect(() => {
    fetchWorkspace();
  }, [fetchWorkspace]);

  // Real WebSocket connection for live MT5 positions & sync broadcasts
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let disposed = false;

    const connect = async () => {
      if (disposed) return;
      const token = await getActiveAuthToken();
      if (!token) return;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${protocol}//${window.location.host}/ws`);

      ws.onopen = () => {
        ws?.send(JSON.stringify({ type: 'auth', token }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as { event?: string };
          if (msg.event === 'auth:ready') {
            setWsConnected(true);
          } else if (msg.event === 'positions:update' || msg.event === 'workspace:sync') {
            fetchWorkspace(true);
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 5000);
        }
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [fetchWorkspace]);

  const filteredTrades = useMemo(() => {
    if (!snapshot) return [];
    return filterTrades(snapshot.trades, filters);
  }, [snapshot, filters]);

  const dashboardMetrics = useMemo(() => {
    if (!snapshot) return null;
    const accountTrades =
      filters.accountId === 'all'
        ? snapshot.trades
        : snapshot.trades.filter((t) => t.accountId === filters.accountId);
    return computeAnalytics(
      accountTrades,
      snapshot.accounts,
      snapshot.openPositions,
      filters.accountId,
    );
  }, [snapshot, filters.accountId]);

  const analyticsMetrics = useMemo(() => {
    if (!snapshot) return null;
    return computeAnalytics(
      filteredTrades,
      snapshot.accounts,
      snapshot.openPositions,
      filters.accountId,
    );
  }, [snapshot, filteredTrades, filters.accountId]);

  const activeCurrency = useMemo(() => {
    if (!snapshot) return 'USD';
    if (filters.accountId !== 'all') {
      const acc = snapshot.accounts.find((a) => a.id === filters.accountId);
      if (acc?.currency) return acc.currency;
    }
    return snapshot.user?.baseCurrency || snapshot.accounts[0]?.currency || 'USD';
  }, [snapshot, filters.accountId]);

  const lastSyncDisplay = useMemo(() => {
    if (!snapshot?.accounts.length) return 'No MT5 sync yet';
    const dates = snapshot.accounts
      .map((a) => (a.lastSyncAt ? new Date(a.lastSyncAt).getTime() : 0))
      .filter((t) => t > 0);
    if (dates.length === 0) return 'Not yet synced';
    return `Last sync ${new Date(Math.max(...dates)).toISOString().replace('T', ' ').slice(5, 16)} UTC`;
  }, [snapshot]);

  const openJournalForTrade = (tradeId: number) => {
    setSelectedJournalTradeId(tradeId);
    setActiveNav('trading-journal');
  };

  const activeNavLabel = NAV_ITEMS.find((i) => i.id === activeNav)?.label ?? 'Dashboard';

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#090b0e] dark:text-zinc-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-white/[0.07] dark:bg-[#0c0f13] lg:flex h-full">
        <div className="flex h-14 items-center gap-2.5 border-b border-slate-200 px-5 dark:border-white/[0.07]">
          <MagnetLogo className="h-7 w-7" />
          <span className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Magnet Journal
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Workspace Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-emerald-600/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/[0.04] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 dark:border-white/[0.07]">
          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
            {snapshot?.user?.name || 'Trader'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
            {snapshot?.user?.email}
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white dark:bg-[#0c0f13]">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4 dark:border-white/[0.07]">
              <div className="flex items-center gap-2">
                <MagnetLogo className="h-6 w-6" />
                <span className="text-sm font-bold">Magnet Journal</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium cursor-pointer ${
                      active
                        ? 'bg-emerald-600/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 p-4 dark:border-white/[0.07]">
              <button
                type="button"
                onClick={onSignOut}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-xs font-medium dark:border-white/10 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col h-full overflow-hidden">
        <header className="sticky top-0 z-30 shrink-0 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md dark:border-white/[0.07] dark:bg-[#090b0e]/95 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 dark:border-white/10 dark:text-zinc-300 lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {activeNavLabel}
            </h1>
            <span className="hidden text-xs text-slate-400 sm:inline">·</span>
            <span className="hidden items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-zinc-400 sm:inline-flex whitespace-nowrap">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  wsConnected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {wsConnected ? 'Live Stream' : 'Connecting'} · {lastSyncDisplay}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {snapshot && snapshot.accounts.length > 0 && (
              <select
                value={String(filters.accountId)}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    accountId: e.target.value === 'all' ? 'all' : Number(e.target.value),
                  }))
                }
                aria-label="Select MT5 Account"
                className="hidden rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 dark:border-white/10 dark:bg-[#11151b] dark:text-zinc-200 md:block"
              >
                <option value="all">All Accounts ({snapshot.accounts.length})</option>
                {snapshot.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => fetchWorkspace()}
              title="Refresh data"
              aria-label="Refresh workspace"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5 cursor-pointer"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                title="Trader profile"
                aria-label="Trader profile"
                aria-expanded={profileMenuOpen}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5 cursor-pointer"
              >
                <User className="h-3.5 w-3.5" />
              </button>

              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-[#101318]">
                    <div className="border-b border-slate-100 px-2.5 py-2 dark:border-white/[0.06]">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {snapshot?.user?.name || 'Trader'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                        {snapshot?.user?.email}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveNav('account-settings');
                        setProfileMenuOpen(false);
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-zinc-200 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Profile &amp; Account Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setDeleteConfirmationText('');
                        setDeleteAccountError('');
                        setShowDeleteAccountModal(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete account
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onSignOut();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-zinc-200 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="hidden items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/5 sm:inline-flex whitespace-nowrap cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Import CSV
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
          {error && (
            <div className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          {loading && !snapshot ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-white/[0.06] dark:bg-[#0e1116]"
                />
              ))}
            </div>
          ) : snapshot && dashboardMetrics && analyticsMetrics ? (
            <>
              {activeNav === 'dashboard' && (
                <DashboardView
                  metrics={dashboardMetrics}
                  accounts={snapshot.accounts}
                  openPositions={
                    filters.accountId === 'all'
                      ? snapshot.openPositions
                      : snapshot.openPositions.filter((p) => p.accountId === filters.accountId)
                  }
                  currency={activeCurrency}
                  onOpenConnectAccount={() => setActiveNav('account-settings')}
                  onOpenImportCsv={() => setImportOpen(true)}
                  onOpenManualTrade={() => setManualOpen(true)}
                  onNavigateLivePositions={() => setActiveNav('live-positions')}
                />
              )}

              {activeNav === 'live-positions' && (
                <LivePositionsView
                  accounts={
                    filters.accountId === 'all'
                      ? snapshot.accounts
                      : snapshot.accounts.filter((a) => a.id === filters.accountId)
                  }
                  openPositions={
                    filters.accountId === 'all'
                      ? snapshot.openPositions
                      : snapshot.openPositions.filter((p) => p.accountId === filters.accountId)
                  }
                  currency={activeCurrency}
                  wsConnected={wsConnected}
                  onGoToSettings={() => setActiveNav('account-settings')}
                />
              )}

              {activeNav === 'trade-history' && (
                <TradeHistoryView
                  trades={
                    filters.accountId === 'all'
                      ? snapshot.trades
                      : snapshot.trades.filter((t) => t.accountId === filters.accountId)
                  }
                  strategies={snapshot.strategies}
                  currency={activeCurrency}
                  onOpenJournal={openJournalForTrade}
                  onOpenImportCsv={() => setImportOpen(true)}
                  onOpenManualTrade={() => setManualOpen(true)}
                  onRefresh={() => fetchWorkspace(true)}
                />
              )}

              {activeNav === 'trading-journal' && (
                <TradingJournalView
                  trades={
                    filters.accountId === 'all'
                      ? snapshot.trades
                      : snapshot.trades.filter((t) => t.accountId === filters.accountId)
                  }
                  strategies={snapshot.strategies}
                  selectedTradeId={selectedJournalTradeId}
                  currency={activeCurrency}
                  onSelectTrade={setSelectedJournalTradeId}
                  onRefresh={() => fetchWorkspace(true)}
                />
              )}

              {activeNav === 'analytics' && (
                <AnalyticsView
                  metrics={analyticsMetrics}
                  filteredTrades={filteredTrades}
                  allTrades={snapshot.trades}
                  accounts={snapshot.accounts}
                  strategies={snapshot.strategies}
                  filters={filters}
                  currency={activeCurrency}
                  onChangeFilters={setFilters}
                />
              )}

              {activeNav === 'trading-calendar' && (
                <CalendarView
                  metrics={dashboardMetrics}
                  currency={activeCurrency}
                  onOpenJournal={openJournalForTrade}
                />
              )}

              {activeNav === 'risk-management' && snapshot.riskSettings && (
                <RiskManagementView
                  metrics={dashboardMetrics}
                  openPositions={
                    filters.accountId === 'all'
                      ? snapshot.openPositions
                      : snapshot.openPositions.filter((p) => p.accountId === filters.accountId)
                  }
                  riskSettings={snapshot.riskSettings}
                  currency={activeCurrency}
                  onRefresh={() => fetchWorkspace(true)}
                />
              )}

              {activeNav === 'account-settings' && (
                <AccountSettingsView
                  user={snapshot.user}
                  accounts={snapshot.accounts ?? []}
                  syncLogs={snapshot.syncLogs ?? []}
                  onRefresh={() => fetchWorkspace(true)}
                  onSignOut={onSignOut}
                />
              )}
            </>
          ) : null}
        </main>
      </div>

      {snapshot && (
        <>
          <ImportCsvModal
            isOpen={importOpen}
            accounts={snapshot.accounts}
            defaultAccountId={filters.accountId === 'all' ? null : filters.accountId}
            onSuccess={() => fetchWorkspace(true)}
            onClose={() => setImportOpen(false)}
          />
          <ManualTradeModal
            isOpen={manualOpen}
            accounts={snapshot.accounts}
            defaultAccountId={filters.accountId === 'all' ? null : filters.accountId}
            onSuccess={() => fetchWorkspace(true)}
            onClose={() => setManualOpen(false)}
          />
        </>
      )}

      {showDeleteAccountModal && snapshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => !deletingAccount && setShowDeleteAccountModal(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-2xl dark:border-rose-900/50 dark:bg-[#12161c]">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 dark:bg-rose-950/50">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Delete Trader Account?
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  {snapshot.user.email}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
              This will permanently delete your profile, MT5 connection bridges, synced trading history, risk rules, and journal notes.
              <span className="font-semibold text-rose-600 dark:text-rose-400"> This cannot be undone.</span>
            </p>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Type <span className="font-mono font-bold text-rose-600 dark:text-rose-400">DELETE</span> to confirm:
              </label>
              <input
                type="text"
                value={deleteConfirmationText}
                onChange={(e) => setDeleteConfirmationText(e.target.value)}
                placeholder="DELETE"
                disabled={deletingAccount}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs uppercase tracking-wider text-slate-900 focus:border-rose-500 focus:outline-none dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>

            {deleteAccountError && (
              <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                {deleteAccountError}
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setShowDeleteAccountModal(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirmationText !== 'DELETE' || deletingAccount}
                onClick={handleDeleteUserAccount}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {deletingAccount ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    Permanently Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
