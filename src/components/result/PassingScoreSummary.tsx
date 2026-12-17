'use client';

import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { MINIMUM_PASS_SCORES, STANDARD_MAX_SCORES } from '@/types/exam';

interface PassingScoreSummaryProps {
  scoreTWK: number;
  scoreTIU: number;
  scoreTKP: number;
  totalScore: number;
  isPassed?: boolean;
  compact?: boolean;
  thresholdOnly?: boolean;
}

const categories = [
  { key: 'TWK', label: 'Wawasan Kebangsaan', color: 'bg-indigo-500' },
  { key: 'TIU', label: 'Intelegensia Umum', color: 'bg-teal-500' },
  { key: 'TKP', label: 'Karakteristik Pribadi', color: 'bg-violet-500' },
] as const;

export default function PassingScoreSummary({
  scoreTWK,
  scoreTIU,
  scoreTKP,
  totalScore,
  isPassed,
  compact = false,
  thresholdOnly = false,
}: PassingScoreSummaryProps) {
  const scores = { TWK: scoreTWK, TIU: scoreTIU, TKP: scoreTKP };
  const passed = isPassed ?? categories.every(({ key }) => scores[key] >= MINIMUM_PASS_SCORES[key]);

  return (
    <section className={`rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900 ${compact ? 'p-5' : 'p-6'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Ambang Batas SKD</p>
          <h2 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">Nilai berikan animasi pada bar ini saat muncul setelah selesai langsung push ke github per kategori</h2>
        </div>
        {!compact && (
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${passed ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300' : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'}`}>
            {passed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
            {passed ? 'LOLOS AMBANG' : 'BELUM LOLOS'}
          </span>
        )}
      </div>

      <div className="mt-5 space-y-4">
        {categories.map(({ key, label, color }) => {
          const score = thresholdOnly ? MINIMUM_PASS_SCORES[key] : scores[key];
          const max = STANDARD_MAX_SCORES[key];
          const threshold = MINIMUM_PASS_SCORES[key];
          const ratio = Math.min(100, Math.max(0, (score / max) * 100));
          const thresholdRatio = (threshold / max) * 100;
          const categoryPassed = score >= threshold;
          return (
            <div key={key}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">{key} <span className="font-normal text-slate-400">· {label}</span></span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{score}<span className="text-slate-400">/{max}</span></span>
              </div>
              <div className="relative h-2.5 rounded-full bg-slate-100 dark:bg-slate-800">
                <div className={`h-full rounded-full ${color}`} style={{ width: `${ratio}%` }} />
                <span className="absolute -top-1 h-4 w-0.5 bg-amber-500" style={{ left: `${thresholdRatio}%` }} title={`Ambang batas ${threshold}`} />
              </div>
              <p className="mt-1 text-[10px] text-slate-400">{thresholdOnly ? `Nilai minimal ${threshold} dari ${max}` : `Ambang batas ${threshold} · ${categoryPassed ? `aman +${score - threshold}` : `kurang ${threshold - score}`}`}</p>
            </div>
          );
        })}
      </div>

      {!thresholdOnly && <div className="mt-4 flex items-center justify-between border-t border-dashed border-slate-200 pt-4 dark:border-slate-700">
        <span className="text-xs text-slate-500 dark:text-slate-400">Total skor</span>
        <span className="font-mono text-xl font-extrabold text-slate-900 dark:text-white">{totalScore}<span className="text-sm font-semibold text-slate-400">/{STANDARD_MAX_SCORES.TOTAL}</span></span>
      </div>}
      {compact && <p className="mt-3 text-[10px] text-slate-400">Garis kuning menandai nilai minimal. Kelulusan ditentukan dengan memenuhi ambang pada setiap kategori.</p>}
    </section>
  );
}
