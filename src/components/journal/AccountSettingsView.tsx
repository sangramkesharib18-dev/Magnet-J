import React, { useState } from 'react';
import { Copy, Download, RefreshCw, Trash2, Check, Loader2, Shield, AlertTriangle } from 'lucide-react';
import {
  formatCurrency,
  type SyncLogData,
  type TradingAccountData,
  type UserProfileData,
} from '../../lib/analytics';
import { authFetch } from '../../lib/firebase';

export const AccountSettingsView: React.FC<{
  user: UserProfileData;
  accounts?: TradingAccountData[];
  syncLogs?: SyncLogData[];
  onRefresh: () => void;
  onSignOut?: () => void;
}> = ({ user, accounts = [], syncLogs = [], onRefresh, onSignOut }) => {
  const safeAccounts = accounts ?? [];
  const safeSyncLogs = syncLogs ?? [];

  const [profileName, setProfileName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const [timezone, setTimezone] = useState(user.timezone || 'UTC');
  const [baseCurrency, setBaseCurrency] = useState(user.baseCurrency || 'USD');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [label, setLabel] = useState('');
  const [broker, setBroker] = useState('');
  const [server, setServer] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountType, setAccountType] = useState('demo');
  const [currency, setCurrency] = useState('USD');
  const [leverage, setLeverage] = useState('100');
  const [initialBalance, setInitialBalance] = useState('10000');
  const [investorPassword, setInvestorPassword] = useState('');
  const [addingAccount, setAddingAccount] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [revealedToken, setRevealedToken] = useState<{ label: string; token: string } | null>(
    null,
  );
  const [copied, setCopied] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    try {
      const resp = await authFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name: profileName, phone, timezone, baseCurrency }),
      });
      if (resp.ok) {
        setProfileMsg('Profile preferences updated');
        onRefresh();
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountError('');
    setAddingAccount(true);
    try {
      const resp = await authFetch('/api/accounts', {
        method: 'POST',
        body: JSON.stringify({
          label,
          broker,
          server,
          accountNumber,
          accountType,
          currency,
          leverage: Number(leverage) || 100,
          initialBalance: Number(initialBalance) || 0,
          investorPassword: investorPassword || undefined,
        }),
      });
      const data = (await resp.json()) as {
        account?: TradingAccountData;
        bridgeToken?: string;
        error?: string;
      };
      if (!resp.ok || !data.bridgeToken) {
        setAccountError(data.error || 'Could not register MT5 account.');
        return;
      }
      setRevealedToken({ label: data.account?.label || accountNumber, token: data.bridgeToken });
      setLabel('');
      setBroker('');
      setServer('');
      setAccountNumber('');
      setInvestorPassword('');
      onRefresh();
    } finally {
      setAddingAccount(false);
    }
  };

  const handleRotateToken = async (acc: TradingAccountData) => {
    const resp = await authFetch(`/api/accounts/${acc.id}/rotate-token`, { method: 'POST' });
    if (resp.ok) {
      const data = (await resp.json()) as { bridgeToken: string };
      setRevealedToken({ label: acc.label, token: data.bridgeToken });
      onRefresh();
    }
  };

  const handleDeleteAccount = async (accountId: number) => {
    const resp = await authFetch(`/api/accounts/${accountId}`, { method: 'DELETE' });
    if (resp.ok) onRefresh();
  };

  const copyCommand = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDeleteUserAccount = async () => {
    setDeletingAccount(true);
    setDeleteError('');
    try {
      const resp = await authFetch('/api/profile', { method: 'DELETE' });
      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        setDeleteError(data.error || 'Failed to delete account. Please try again.');
        return;
      }
      setShowDeleteModal(false);
      onSignOut?.();
    } catch {
      setDeleteError('An unexpected error occurred while deleting your account.');
    } finally {
      setDeletingAccount(false);
    }
  };

  const appOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  return (
    <div className="space-y-6">
      {/* Revealed Bridge Token Alert */}
      {revealedToken && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/[0.08] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
              Bridge Token Generated for {revealedToken.label}
            </h3>
            <button
              type="button"
              onClick={() => copyCommand(revealedToken.token)}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Token'}
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-700 dark:text-zinc-300">
            Save this token now—only its SHA-256 hash is stored in PostgreSQL. Paste it into your local Windows MT5 Python bridge or MQL5 Expert Advisor:
          </p>
          <pre className="mt-3 overflow-x-auto rounded-lg border border-emerald-500/25 bg-black/80 p-3 font-mono text-[11px] text-emerald-300">
            {`$env:MAGNET_API_URL="${appOrigin}"\n$env:MAGNET_BRIDGE_TOKEN="${revealedToken.token}"\npython mt5_bridge.py`}
          </pre>
        </div>
      )}

      {/* Connect New MT5 Account + Local Bridge Downloads */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <form
          onSubmit={handleAddAccount}
          className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116] xl:col-span-7"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Connect MetaTrader 5 Account (Read-Only)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                Credentials are encrypted at rest (AES-256-GCM) and never returned to the browser.
              </p>
            </div>
            <Shield className="h-4 w-4 text-emerald-500 shrink-0" />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Account Label
              </label>
              <input
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. IC Markets Raw - Live"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Broker Name
              </label>
              <input
                type="text"
                required
                value={broker}
                onChange={(e) => setBroker(e.target.value)}
                placeholder="e.g. IC Markets, FTMO, Pepperstone"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                MT5 Server
              </label>
              <input
                type="text"
                required
                value={server}
                onChange={(e) => setServer(e.target.value)}
                placeholder="e.g. ICMarketsSC-Live01"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                MT5 Login / Account Number
              </label>
              <input
                type="text"
                required
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="51290481"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Account Type
              </label>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              >
                <option value="live">Live</option>
                <option value="demo">Demo</option>
                <option value="prop">Prop Firm</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              >
                {['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Leverage (1:N)
              </label>
              <input
                type="number"
                value={leverage}
                onChange={(e) => setLeverage(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Starting Balance
              </label>
              <input
                type="number"
                step="0.01"
                value={initialBalance}
                onChange={(e) => setInitialBalance(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
          </div>

          <div className="mt-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Read-Only Investor Password (optional, encrypted at rest)
            </label>
            <input
              type="password"
              value={investorPassword}
              onChange={(e) => setInvestorPassword(e.target.value)}
              placeholder="Investor password only (never master trading password)"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
            />
          </div>

          {accountError && <p className="mt-3 text-xs text-rose-500">{accountError}</p>}

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={addingAccount}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-400 dark:text-zinc-950 cursor-pointer"
            >
              {addingAccount && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Register Account & Generate Bridge Token
            </button>
          </div>
        </form>

        {/* Local Windows MT5 Connector Downloads */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116] xl:col-span-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Windows MT5 Connector Files
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
            Because cloud browsers cannot read your local Windows MetaTrader 5 IPC directly, run either the read-only Python bridge or attach the MQL5 Expert Advisor inside MT5.
          </p>

          <div className="mt-4 space-y-2.5">
            {[
              {
                name: 'mt5_bridge.py',
                desc: 'Python MT5 package connector (WebSocket + REST auto-reconnect)',
              },
              {
                name: 'MagnetJournalBridge.mq5',
                desc: 'MQL5 Expert Advisor bridge using MT5 WebRequest',
              },
              {
                name: 'requirements.txt',
                desc: 'Python dependencies (MetaTrader5, websockets, requests)',
              },
              {
                name: 'README.md',
                desc: 'Setup, environment variables, migrations, & deployment guide',
              },
            ].map((file) => (
              <a
                key={file.name}
                href={`/api/mt5/connector/${file.name}`}
                download={file.name}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/[0.03]"
              >
                <div>
                  <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                    {file.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                    {file.desc}
                  </div>
                </div>
                <Download className="h-4 w-4 shrink-0 text-emerald-500" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Connected MT5 Accounts Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Registered MT5 Accounts ({safeAccounts.length})
        </h3>
        {safeAccounts.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-zinc-500">
            No MT5 accounts registered yet. Use the form above to add one or multiple MT5 accounts.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-white/[0.07] dark:text-zinc-400">
                  <th className="py-2.5 font-medium">Account</th>
                  <th className="py-2.5 font-medium">Server / Login</th>
                  <th className="py-2.5 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Balance</th>
                  <th className="py-2.5 text-right font-medium">Equity</th>
                  <th className="py-2.5 text-right font-medium">Leverage</th>
                  <th className="py-2.5 text-right font-medium">Token</th>
                  <th className="py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {safeAccounts.map((acc) => (
                  <tr key={acc.id}>
                    <td className="py-3 font-sans">
                      <div className="font-semibold text-slate-900 dark:text-white">{acc.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {acc.broker} · {acc.accountType.toUpperCase()}
                      </div>
                    </td>
                    <td className="py-3 text-slate-700 dark:text-zinc-300">
                      <div>{acc.accountNumber}</div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400">{acc.server}</div>
                    </td>
                    <td className="py-3 font-sans">
                      <span
                        className={
                          acc.connectionStatus === 'connected'
                            ? 'font-medium text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-zinc-400'
                        }
                      >
                        {acc.connectionStatus === 'connected' ? 'Connected' : 'Ready (Bridge / CSV)'}
                      </span>
                      {acc.lastSyncAt && (
                        <div className="font-mono text-[10px] text-slate-400">
                          Synced {new Date(acc.lastSyncAt).toISOString().replace('T', ' ').slice(0, 16)}
                        </div>
                      )}
                    </td>
                    <td className="py-3 text-right">{formatCurrency(acc.balance, acc.currency)}</td>
                    <td className="py-3 text-right">{formatCurrency(acc.equity, acc.currency)}</td>
                    <td className="py-3 text-right">1:{acc.leverage}</td>
                    <td className="py-3 text-right text-slate-500 dark:text-zinc-400">
                      {acc.bridgeTokenPrefix}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleRotateToken(acc)}
                          title="Rotate bridge token"
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 font-sans text-[11px] text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-200 cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" />
                          New Token
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAccount(acc.id)}
                          aria-label="Remove account"
                          className="rounded p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Trader Profile & Sync Logs */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Trader Profile & Timezone
          </h3>
          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Name
              </label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Email (Account)
              </label>
              <input
                type="email"
                disabled
                value={user.email}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-500 dark:border-white/10 dark:bg-[#151a21] dark:text-zinc-400 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Phone No
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 019-2834"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Timezone
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                >
                  {[
                    'UTC',
                    'America/New_York',
                    'Europe/London',
                    'Europe/Berlin',
                    'Asia/Dubai',
                    'Asia/Kolkata',
                    'Asia/Singapore',
                    'Asia/Tokyo',
                  ].map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Base Display Currency
                </label>
                <select
                  value={baseCurrency}
                  onChange={(e) => setBaseCurrency(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
                >
                  {['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD'].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs text-emerald-600 dark:text-emerald-400">{profileMsg}</span>
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-zinc-950 cursor-pointer"
            >
              {savingProfile ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.07] dark:bg-[#0e1116]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Recent Synchronization Logs
          </h3>
          <div className="mt-3 max-h-60 space-y-2 overflow-y-auto">
            {safeSyncLogs.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-zinc-500">
                No sync events recorded yet.
              </p>
            ) : (
              safeSyncLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2 text-xs last:border-b-0 dark:border-white/[0.05]"
                >
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">
                      {log.syncType} · {log.status}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {log.message}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 whitespace-nowrap">
                    {new Date(log.createdAt).toISOString().replace('T', ' ').slice(5, 16)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Danger Zone: Delete Account */}
      <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-5 dark:border-rose-900/30 dark:bg-rose-950/10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Danger Zone: Delete Account
              </h3>
            </div>
            <p className="mt-1 text-xs text-rose-700/90 dark:text-rose-300/70 max-w-xl">
              Permanently remove your trader account, all connected MT5 bridge configurations, trade logs, notes, screenshots, and analytical statistics. This action is irreversible.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeleteError('');
              setDeleteConfirmationText('');
              setShowDeleteModal(true);
            }}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 active:scale-95 transition-all cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Account
          </button>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => !deletingAccount && setShowDeleteModal(false)}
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
                  {user.email}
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

            {deleteError && (
              <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setShowDeleteModal(false)}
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
