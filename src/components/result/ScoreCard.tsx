'use client';

import React from 'react';

interface ScoreCardProps {
  title: string;
  subtitle: string;
  score: number;
  maxScore: number;
  highlight?: boolean;
  footnote?: string;
}

export default function ScoreCard({
  title,
  subtitle,
  score,
  maxScore,
  highlight = false,
  footnote,
}: ScoreCardProps) {
  const pct = maxScore > 0 ? Math.min(100, Math.round((score / maxScore) * 100)) : 0;

  return (
    <div
      className={`print-card flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
        highlight
          ? 'border-blue-600 bg-blue-700 text-white shadow-md dark:border-blue-500 dark:bg-blue-700'
          : 'border-slate-200 bg-white text-slate-900 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:text-white'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-xs font-extrabold uppercase tracking-wider ${
              highlight ? 'text-blue-100' : 'text-blue-700 dark:text-blue-400'
            }`}
          >
            {title}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
              highlight
                ? 'bg-blue-800 text-blue-100'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {pct}%
          </span>
        </div>

        <p
          className={`mt-0.5 text-xs ${
            highlight ? 'text-blue-100/90' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {subtitle}
        </p>

        <div className="mt-4 flex items-baseline gap-1.5">
          <span className="text-3xl font-extrabold tracking-tight sm:text-4xl">{score}</span>
          <span
            className={`text-sm font-semibold ${
              highlight ? 'text-blue-200' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            / {maxScore}
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <div
          className={`h-2 w-full overflow-hidden rounded-full ${
            highlight ? 'bg-blue-900/70' : 'bg-slate-100 dark:bg-slate-800'
          }`}
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              highlight ? 'bg-white' : 'bg-blue-600 dark:bg-blue-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
        {footnote && (
          <p
            className={`text-[11px] ${
              highlight ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {footnote}
          </p>
        )}
      </div>
    </div>
  );
}
