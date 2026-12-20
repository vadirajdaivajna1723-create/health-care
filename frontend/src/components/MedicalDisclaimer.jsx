import React from 'react';
import { ShieldAlert, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function MedicalDisclaimer({ compact = false, className = '' }) {
  const { t } = useLanguage();

  if (compact) {
    return (
      <div
        className={`flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200 ${className}`}
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
        <span>{t.disclaimer.short}</span>
      </div>
    );
  }

  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border border-amber-200/90 bg-amber-50/85 p-4 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-100 ${className}`}
    >
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
        <ShieldAlert className="h-4 w-4" />
      </div>
      <div>
        <p className="font-semibold text-amber-900 dark:text-amber-200">{t.disclaimer.title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-amber-900/85 dark:text-amber-100/80">
          {t.disclaimer.body}
        </p>
      </div>
    </div>
  );
}
