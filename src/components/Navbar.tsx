import React from 'react';
import { Moon, Sun } from 'lucide-react';

interface NavbarProps {
  onOpenAuth: (mode: 'signup' | 'login') => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function MagnetLogo({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#101419" stroke="#10b981" strokeOpacity="0.4" />
      <path
        d="M9.5 11V17C9.5 20.59 12.41 23.5 16 23.5C19.59 23.5 22.5 20.59 22.5 17V11"
        stroke="url(#magnetEmerald)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="M9.5 9.2V12.2" stroke="#f8fafc" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M22.5 9.2V12.2" stroke="#34d399" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M14 16L16.2 13.5L18.2 15.2L20.4 11.8"
        stroke="#fbbf24"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="magnetEmerald" x1="9.5" y1="11" x2="22.5" y2="23.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f8fafc" />
          <stop offset="1" stopColor="#10b981" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenAuth, isDark, onToggleTheme }) => {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md transition-colors dark:border-white/[0.07] dark:bg-[#090b0e]/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-8 sm:px-6 sm:py-3.5">
        <a
          href="#"
          className="flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:gap-2.5"
        >
          <MagnetLogo className="h-6 w-6 sm:h-7 sm:w-7" />
          <span className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white sm:text-[17px]">
            Magnet Journal
          </span>
        </a>

        <div className="flex items-center gap-2 shrink-0 sm:gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200 hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.09] dark:hover:text-white cursor-pointer sm:h-9 sm:w-9"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => onOpenAuth('signup')}
            className="rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300 whitespace-nowrap shrink-0 cursor-pointer sm:px-4 sm:py-2 sm:text-xs"
          >
            Start Free Journal
          </button>
        </div>
      </div>
    </header>
  );
};
