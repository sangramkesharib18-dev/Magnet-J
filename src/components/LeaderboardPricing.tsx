import React from 'react';
import { MagnetLogo } from './Navbar';

export const LeaderboardPricing: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 dark:border-white/[0.07] py-10 transition-colors">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 sm:flex-row">
        <div className="flex items-center gap-2.5">
          <MagnetLogo className="h-6 w-6" />
          <span className="text-sm font-bold text-slate-900 dark:text-white">Magnet Journal</span>
        </div>

        <p className="text-xs text-slate-500 dark:text-zinc-600">
          © {new Date().getFullYear()} Magnet Journal. All rights reserved.
        </p>
      </div>
    </footer>
  );
};
