/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { Navbar } from './components/Navbar';
import { HeroDashboard } from './components/HeroDashboard';
import { LeaderboardPricing } from './components/LeaderboardPricing';
import { AuthModal, type TraderProfile } from './components/AuthModal';
import { JournalWorkspace } from './components/journal/JournalWorkspace';
import { auth, getMemoryAuthToken, logOut } from './lib/firebase';

export default function App() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');
  const [currentUser, setCurrentUser] = useState<TraderProfile | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('magnet-journal-theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('magnet-journal-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage failures
    }
  }, [isDark]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        setCurrentUser({
          uid: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Trader',
          email: fbUser.email || '',
          provider: 'google',
        });
      } else if (!getMemoryAuthToken()) {
        setCurrentUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleOpenAuth = (mode: 'signup' | 'login') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (profile: TraderProfile) => {
    setCurrentUser(profile);
    setAuthModalOpen(false);
  };

  const handleSignOut = async () => {
    await logOut();
    setCurrentUser(null);
  };

  if (currentUser) {
    return (
      <JournalWorkspace
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-[#090b0e] dark:text-zinc-100 transition-colors">
      <Navbar
        onOpenAuth={handleOpenAuth}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      <main className="flex-1">
        <HeroDashboard onOpenAuth={handleOpenAuth} currentUser={currentUser} />
        <LeaderboardPricing />
      </main>

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authMode}
        currentUser={currentUser}
        onAuthSuccess={handleAuthSuccess}
        onSignOut={handleSignOut}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
