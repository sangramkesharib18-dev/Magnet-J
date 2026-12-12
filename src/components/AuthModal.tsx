import React, { useState } from 'react';
import { X, Eye, EyeOff, Loader2 } from 'lucide-react';
import { MagnetLogo } from './Navbar';
import { setMemoryAuthToken, signInWithGoogle } from '../lib/firebase';

export interface TraderProfile {
  name: string;
  email: string;
  uid?: string;
  provider?: 'google' | 'email';
}

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'signup' | 'login';
  currentUser: TraderProfile | null;
  onAuthSuccess: (profile: TraderProfile) => void;
  onSignOut: () => void;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  currentUser,
  onAuthSuccess,
  onSignOut,
  onClose,
}) => {
  const [mode, setMode] = useState<'signup' | 'login'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const modalCardRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMode(initialMode);
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setError('');
    setLoading(false);
  }, [initialMode, isOpen]);

  React.useEffect(() => {
    if (isOpen && modalCardRef.current) {
      modalCardRef.current.scrollTop = 0;
    }
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithGoogle();
      const user = cred.user;
      onAuthSuccess({
        uid: user.uid,
        name: user.displayName || user.email?.split('@')[0] || 'Trader',
        email: user.email || '',
        provider: 'google',
      });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your trader name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'signup'
            ? { name: name.trim(), email: email.trim(), password }
            : { email: email.trim(), password },
        ),
      });
      const data = (await resp.json()) as {
        token?: string;
        user?: { uid: string; name: string; email: string };
        error?: string;
      };

      if (!resp.ok || !data.token || !data.user) {
        setError(data.error || 'Authentication failed. Please check your credentials.');
        return;
      }

      setMemoryAuthToken(data.token);
      onAuthSuccess({
        uid: data.user.uid,
        name: data.user.name,
        email: data.user.email,
        provider: 'email',
      });
      onClose();
    } catch {
      setError('Unable to reach authentication server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex overflow-y-auto bg-slate-950/45 dark:bg-black/65 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        ref={modalCardRef}
        className="relative m-auto w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-white/60 bg-white/75 p-6 sm:p-7 shadow-[0_24px_80px_rgba(15,23,42,0.22)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl dark:border-white/15 dark:bg-[#0d1014]/70 dark:ring-white/10 dark:shadow-[0_24px_80px_rgba(0,0,0,0.8)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <MagnetLogo className="h-7 w-7" />
          <span className="text-base font-bold text-slate-900 dark:text-white">Magnet Journal</span>
        </div>

        {currentUser ? (
          <div className="mt-6 text-center">
            <h3 id="auth-modal-title" className="text-xl font-bold text-slate-900 dark:text-white">
              Signed in
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
              Welcome, <span className="font-semibold text-slate-900 dark:text-white">{currentUser.name}</span>.
              {' Your Magnet Journal session is active.'}
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300 cursor-pointer"
              >
                Open Trading Journal
              </button>
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                }}
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#111419] dark:text-zinc-300 dark:hover:text-white cursor-pointer"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <>
            <h3 id="auth-modal-title" className="mt-5 text-xl font-bold text-slate-900 dark:text-white">
              {mode === 'signup' ? 'Create your Magnet Journal account' : 'Welcome back'}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
              {mode === 'signup'
                ? 'Link your MT5 account in seconds and track your real edge.'
                : 'Sign in to access your MT5 trading journal, live positions, and analytics.'}
            </p>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white/90 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-white disabled:opacity-60 dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/[0.1] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-4 flex items-center gap-3 text-xs text-slate-400 dark:text-zinc-500">
              <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
              <span>or with email</span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Trader name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/10 dark:bg-[#080a0d] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-emerald-400"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="trader@example.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/10 dark:bg-[#080a0d] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-emerald-400"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/10 dark:bg-[#080a0d] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-emerald-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition-colors hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-confirm-password" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Confirm password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="auth-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/10 dark:bg-[#080a0d] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-emerald-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition-colors hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300 cursor-pointer"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'signup' ? 'Create free account' : 'Sign in'}
              </button>
            </form>

            <div className="mt-5 text-center text-xs text-slate-600 dark:text-zinc-400">
              {mode === 'signup' ? (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className="font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 cursor-pointer"
                  >
                    Sign in
                  </button>
                </>
              ) : (
                <>
                  New to Magnet Journal?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError('');
                    }}
                    className="font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 cursor-pointer"
                  >
                    Sign up free
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
