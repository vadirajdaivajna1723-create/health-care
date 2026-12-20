import React from 'react';

export function CardSkeleton({ count = 6 }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="med-card p-5 animate-pulse">
          <div className="flex items-start justify-between gap-3">
            <div className="h-5 w-2/3 rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="h-5 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="mt-3 h-4 w-1/2 rounded-md bg-slate-100 dark:bg-slate-800/70" />
          <div className="mt-4 space-y-2">
            <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
            <div className="h-3 w-5/6 rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
          <div className="mt-5 h-9 w-full rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="med-card p-6">
        <div className="h-7 w-1/2 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="mt-3 h-4 w-1/3 rounded bg-slate-100 dark:bg-slate-800/70" />
        <div className="mt-5 flex gap-2">
          <div className="h-6 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="h-6 w-28 rounded-full bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
      {[1, 2, 3].map((i) => (
        <div key={i} className="med-card p-6 space-y-2.5">
          <div className="h-5 w-44 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-3.5 w-11/12 rounded bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-3.5 w-4/5 rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
      ))}
    </div>
  );
}
