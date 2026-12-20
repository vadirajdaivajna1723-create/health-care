import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Menu, Search, Sun, Moon, Languages, Siren, UserCircle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function Topbar({ onOpenMobile }) {
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage, t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) {
      navigate('/medicines');
      return;
    }
    navigate(`/medicines?q=${encodeURIComponent(cleaned)}`);
    setQuery('');
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-surface-dark/90 sm:px-6">
      <button
        onClick={onOpenMobile}
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        aria-label="Open navigation menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <form onSubmit={handleGlobalSearch} className="relative flex-1 max-w-xl">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.topbar.globalSearchPlaceholder}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-medical-500 focus:bg-white focus:ring-4 focus:ring-medical-500/10 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-medical-400"
        />
      </form>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={toggleLanguage}
          title={language === 'en' ? 'Switch to Kannada' : 'Switch to English'}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-medical-300 hover:text-medical-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-medical-600 dark:hover:text-medical-300"
        >
          <Languages className="h-4 w-4 text-medical-600 dark:text-medical-400" />
          <span className="hidden sm:inline">{t.topbar.language}</span>
        </button>

        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? t.topbar.lightMode : t.topbar.darkMode}
          aria-label="Toggle theme"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-medical-300 hover:text-medical-700 dark:border-slate-700 dark:bg-slate-900 dark:text-amber-300 dark:hover:border-medical-600"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <Link
          to="/emergency"
          className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-xl bg-red-600 px-3 text-xs font-bold text-white shadow-sm transition hover:bg-red-700"
        >
          <Siren className="h-4 w-4" />
          <span className="hidden md:inline">{t.topbar.emergencyCall}</span>
        </Link>

        <Link
          to="/profile"
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-medical-300 hover:text-medical-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <UserCircle className="h-5 w-5 text-medical-600 dark:text-medical-400" />
          <span className="hidden xl:inline max-w-[100px] truncate">
            {user ? user.displayName || user.email?.split('@')[0] : t.topbar.signIn}
          </span>
        </Link>
      </div>
    </header>
  );
}
