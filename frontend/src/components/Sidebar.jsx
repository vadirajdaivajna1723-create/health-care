import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Sparkles,
  Pill,
  ScanLine,
  MessageSquareText,
  Stethoscope,
  Hospital,
  Siren,
  UserCircle,
  HeartPulse,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const { t } = useLanguage();

  const navGroups = [
    {
      items: [
        { to: '/', label: t.nav.dashboard, icon: LayoutDashboard, end: true },
        { to: '/assistant', label: t.nav.assistant, icon: Sparkles },
        { to: '/medicines', label: t.nav.medicines, icon: Pill },
        { to: '/scanner', label: t.nav.scanner, icon: ScanLine, highlight: true },
        { to: '/chatbot', label: t.nav.chatbot, icon: MessageSquareText },
      ],
    },
    {
      items: [
        { to: '/doctors', label: t.nav.doctors, icon: Stethoscope },
        { to: '/hospitals', label: t.nav.hospitals, icon: Hospital },
        { to: '/emergency', label: t.nav.emergency, icon: Siren, danger: true },
      ],
    },
    {
      items: [{ to: '/profile', label: t.nav.profile, icon: UserCircle }],
    },
  ];

  const renderContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5 dark:border-slate-800">
        <NavLink to="/" onClick={onCloseMobile} className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-medical-600 to-medical-500 text-white shadow-soft">
            <HeartPulse className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
              {t.brandName}
            </div>
            <div className="text-[11px] font-medium text-medical-600 dark:text-medical-400">
              {t.brandTagline}
            </div>
          </div>
        </NavLink>
        {isMobile && (
          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group, gIdx) => (
          <div key={gIdx} className="space-y-1">
            {gIdx > 0 && <div className="mx-3 mb-3 border-t border-slate-200/70 dark:border-slate-800" />}
            {group.items.map(({ to, label, icon: Icon, end, danger, highlight }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  [
                    'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150',
                    isActive
                      ? danger
                        ? 'bg-red-50 text-red-700 font-semibold dark:bg-red-950/50 dark:text-red-300'
                        : 'bg-medical-600 text-white font-semibold shadow-soft dark:bg-medical-500 dark:text-slate-950'
                      : danger
                      ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/35'
                      : 'text-slate-600 hover:bg-medical-50/80 hover:text-medical-700 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-medical-300',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 transition-transform group-hover:scale-105 ${
                        isActive
                          ? ''
                          : danger
                          ? 'text-red-500'
                          : highlight
                          ? 'text-medical-600 dark:text-medical-400'
                          : ''
                      }`}
                    />
                    <span className="truncate">{label}</span>
                    {highlight && !isActive && (
                      <span className="ml-auto rounded-full bg-medical-100 px-2 py-0.5 text-[10px] font-bold text-medical-700 dark:bg-medical-900/70 dark:text-medical-300">
                        AI
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-200/80 p-3.5 dark:border-slate-800">
        <a
          href="tel:112"
          className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/45 dark:text-red-300 dark:hover:bg-red-950/70"
        >
          <Siren className="h-4 w-4 animate-pulse-soft" />
          {t.topbar.emergencyCall}
        </a>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200/80 lg:bg-white dark:lg:border-slate-800 dark:lg:bg-surface-dark">
        {renderContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-2xl dark:bg-surface-dark">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
