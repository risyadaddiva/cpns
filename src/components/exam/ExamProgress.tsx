'use client';

import React from 'react';
import { ProgressBreakdown } from '@/lib/answerManager';

interface ExamProgressProps {
  progress: ProgressBreakdown;
}

export default function ExamProgress({ progress }: ExamProgressProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          Progres Pengerjaan
        </span>
        <span className="font-bold text-blue-700 dark:text-blue-400">
          {progress.answered} / {progress.total} Dijawab ({progress.percentage}%)
        </span>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-blue-600 transition-all duration-300 dark:bg-blue-500"
          style={{ width: `${progress.percentage}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
        <div className="rounded-lg border border-blue-200/80 bg-blue-50/70 px-2 py-1.5 dark:border-blue-900/60 dark:bg-blue-950/40">
          <span className="block font-bold text-blue-700 dark:text-blue-300">
            {progress.answered}
          </span>
          <span className="text-slate-600 dark:text-slate-400">Dijawab</span>
        </div>
        <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-2 py-1.5 dark:border-amber-900/60 dark:bg-amber-950/40">
          <span className="block font-bold text-amber-700 dark:text-amber-300">
            {progress.flagged}
          </span>
          <span className="text-slate-600 dark:text-slate-400">Ditandai</span>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-800 dark:bg-slate-800/60">
          <span className="block font-bold text-slate-800 dark:text-slate-200">
            {progress.unanswered}
          </span>
          <span className="text-slate-500 dark:text-slate-400">Kosong</span>
        </div>
      </div>
    </div>
  );
}
