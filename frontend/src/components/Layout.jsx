import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useLanguage } from '../context/LanguageContext';

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-canvas-light dark:bg-canvas-dark">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <Topbar onOpenMobile={() => setMobileOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 animate-fade-up">
          {children}
        </main>

        <footer className="border-t border-slate-200/70 bg-white/70 px-4 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-surface-dark/60 dark:text-slate-400">
          <p className="font-medium text-slate-600 dark:text-slate-300">
            {t.brandName} – {t.brandTagline}
          </p>
          <p className="mt-1 max-w-3xl mx-auto">{t.disclaimer.short}</p>
        </footer>
      </div>
    </div>
  );
}
