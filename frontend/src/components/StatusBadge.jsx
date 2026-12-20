import React from 'react';
import { CheckCircle2, AlertCircle, ShieldQuestion, Pill, Info } from 'lucide-react';

const styles = {
  verified: {
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    Icon: CheckCircle2,
  },
  unverified: {
    cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    Icon: ShieldQuestion,
  },
  danger: {
    cls: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/70',
    Icon: AlertCircle,
  },
  rx: {
    cls: 'bg-medical-50 text-medical-700 border-medical-200 dark:bg-medical-950/60 dark:text-medical-300 dark:border-medical-800/70',
    Icon: Pill,
  },
  otc: {
    cls: 'bg-clinical-50 text-clinical-600 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/70',
    Icon: CheckCircle2,
  },
  neutral: {
    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    Icon: Info,
  },
};

export default function StatusBadge({ variant = 'neutral', children, showIcon = true, className = '' }) {
  const cfg = styles[variant] || styles.neutral;
  const { Icon } = cfg;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cfg.cls} ${className}`}
    >
      {showIcon && <Icon className="h-3.5 w-3.5 shrink-0" />}
      {children}
    </span>
  );
}
