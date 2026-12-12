import React, { useState } from 'react';
import { X, Upload, Download, Loader2 } from 'lucide-react';
import type { TradingAccountData } from '../../lib/analytics';
import { authFetch } from '../../lib/firebase';

export const ImportCsvModal: React.FC<{
  isOpen: boolean;
  accounts: TradingAccountData[];
  defaultAccountId: number | null;
  onSuccess: () => void;
  onClose: () => void;
}> = ({ isOpen, accounts, defaultAccountId, onSuccess, onClose }) => {
  const [accountId, setAccountId] = useState<string>(
    defaultAccountId ? String(defaultAccountId) : accounts[0] ? String(accounts[0].id) : '',
  );
  const [content, setContent] = useState('');
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resultMsg, setResultMsg] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setAccountId(
        defaultAccountId ? String(defaultAccountId) : accounts[0] ? String(accounts[0].id) : '',
      );
      setError('');
      setResultMsg('');
    }
  }, [isOpen, defaultAccountId, accounts]);

  if (!isOpen) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const text = await file.text();
    setContent(text);
    setError('');
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId) {
      setError('Please register an MT5 account in Account Settings first.');
      return;
    }
    if (!content.trim()) {
      setError('Upload an MT5 CSV/HTML report or paste trade rows below.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const resp = await authFetch('/api/trades/import-csv', {
        method: 'POST',
        body: JSON.stringify({ accountId: Number(accountId), content }),
      });
      const data = (await resp.json()) as {
        importedCount?: number;
        duplicatesSkipped?: number;
        error?: string;
      };
      if (!resp.ok) {
        setError(data.error || 'Import failed.');
        return;
      }
      setResultMsg(
        `Imported ${data.importedCount ?? 0} trade(s). Skipped ${data.duplicatesSkipped ?? 0} duplicate(s).`,
      );
      onSuccess();
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#101318]">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/5 dark:hover:text-white cursor-pointer"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          Import MT5 History Report (CSV / HTML)
        </h3>
        <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
          Upload an exported MetaTrader 5 history report or CSV file. Duplicate tickets are automatically skipped.
        </p>

        <form onSubmit={handleImport} className="mt-5 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Target MT5 Account
              </label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              >
                {accounts.length === 0 && <option value="">No accounts registered</option>}
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.label} ({acc.accountNumber})
                  </option>
                ))}
              </select>
            </div>

            <a
              href="/api/trades/csv-template"
              download="mt5_trade_history_template.csv"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
            >
              <Download className="h-3.5 w-3.5" />
              Sample CSV Template
            </a>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-center transition-colors hover:border-emerald-500 dark:border-white/15 dark:bg-black/20">
            <Upload className="h-5 w-5 text-emerald-500" />
            <span className="mt-2 text-xs font-medium text-slate-700 dark:text-zinc-200">
              {fileName || 'Click to choose MT5 .csv, .tsv, or ReportHistory.html file'}
            </span>
            <input
              type="file"
              accept=".csv,.tsv,.txt,.html,.htm"
              onChange={handleFile}
              className="hidden"
            />
          </label>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Or paste CSV rows directly
            </label>
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Ticket,Symbol,Type,Volume,OpenTime,OpenPrice,CloseTime,ClosePrice,SL,TP,Commission,Swap,Profit"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-[11px] text-slate-900 dark:border-white/10 dark:bg-[#090b0e] dark:text-zinc-200"
            />
          </div>

          {error && <p className="text-xs text-rose-500">{error}</p>}
          {resultMsg && <p className="text-xs text-emerald-500">{resultMsg}</p>}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 dark:border-white/10 dark:text-zinc-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || accounts.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950 cursor-pointer"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Import Trades
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ManualTradeModal: React.FC<{
  isOpen: boolean;
  accounts: TradingAccountData[];
  defaultAccountId: number | null;
  onSuccess: () => void;
  onClose: () => void;
}> = ({ isOpen, accounts, defaultAccountId, onSuccess, onClose }) => {
  const [accountId, setAccountId] = useState<string>(
    defaultAccountId ? String(defaultAccountId) : accounts[0] ? String(accounts[0].id) : '',
  );
  const [symbol, setSymbol] = useState('XAUUSD');
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [volume, setVolume] = useState('0.50');
  const [entryPrice, setEntryPrice] = useState('');
  const [exitPrice, setExitPrice] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [grossProfit, setGrossProfit] = useState('');
  const [commission, setCommission] = useState('0');
  const [swap, setSwap] = useState('0');
  const [openTime, setOpenTime] = useState(() =>
    new Date(Date.now() - 3600_000).toISOString().slice(0, 16),
  );
  const [closeTime, setCloseTime] = useState(() => new Date().toISOString().slice(0, 16));
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setAccountId(
        defaultAccountId ? String(defaultAccountId) : accounts[0] ? String(accounts[0].id) : '',
      );
      setError('');
    }
  }, [isOpen, defaultAccountId, accounts]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId) {
      setError('Register an MT5 account in Account Settings first.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const resp = await authFetch('/api/trades/manual', {
        method: 'POST',
        body: JSON.stringify({
          accountId: Number(accountId),
          symbol,
          side,
          volume: Number(volume),
          entryPrice: Number(entryPrice),
          exitPrice: Number(exitPrice),
          stopLoss: stopLoss ? Number(stopLoss) : null,
          takeProfit: takeProfit ? Number(takeProfit) : null,
          grossProfit: Number(grossProfit),
          commission: Number(commission) || 0,
          swap: Number(swap) || 0,
          openTime: new Date(openTime).toISOString(),
          closeTime: new Date(closeTime).toISOString(),
          comment,
        }),
      });
      const data = (await resp.json()) as { error?: string };
      if (!resp.ok) {
        setError(data.error || 'Could not save trade.');
        return;
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log trade.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#101318]">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/5 dark:hover:text-white cursor-pointer"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Log Closed Trade</h3>
        <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
          Manually record an execution to PostgreSQL alongside your MT5 synced trades.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Account</label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Instrument</label>
              <input
                type="text"
                required
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-mono dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Direction</label>
              <select
                value={side}
                onChange={(e) => setSide(e.target.value as 'BUY' | 'SELL')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              >
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Lot Size</label>
              <input
                type="number"
                step="0.01"
                required
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-mono dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Gross P&L</label>
              <input
                type="number"
                step="0.01"
                required
                value={grossProfit}
                onChange={(e) => setGrossProfit(e.target.value)}
                placeholder="250.00"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-mono dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Entry Price</label>
              <input
                type="number"
                step="any"
                required
                value={entryPrice}
                onChange={(e) => setEntryPrice(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-mono dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Exit Price</label>
              <input
                type="number"
                step="any"
                required
                value={exitPrice}
                onChange={(e) => setExitPrice(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-mono dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Stop Loss</label>
              <input
                type="number"
                step="any"
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-mono dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Take Profit</label>
              <input
                type="number"
                step="any"
                value={takeProfit}
                onChange={(e) => setTakeProfit(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-mono dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Commission</label>
              <input
                type="number"
                step="0.01"
                value={commission}
                onChange={(e) => setCommission(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-mono dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Swap</label>
              <input
                type="number"
                step="0.01"
                value={swap}
                onChange={(e) => setSwap(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-mono dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Open Time (UTC)</label>
              <input
                type="datetime-local"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-mono dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Close Time (UTC)</label>
              <input
                type="datetime-local"
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-mono dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">Comment</label>
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Optional setup note"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#090b0e] dark:text-white"
            />
          </div>

          {error && <p className="text-xs text-rose-500">{error}</p>}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 dark:border-white/10 dark:text-zinc-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950 cursor-pointer"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Trade
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
