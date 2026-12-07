'use client';

import React, { useState } from 'react';
import { LayoutGrid, X } from 'lucide-react';
import { OptionLetter, QuestionCategory, SessionQuestion } from '@/types/exam';
import { ProgressBreakdown } from '@/lib/answerManager';
import ExamProgress from './ExamProgress';

interface QuestionNavigationProps {
  questions: SessionQuestion[];
  currentIndex: number;
  answers: Record<string, OptionLetter>;
  flagged: Record<string, boolean>;
  progress: ProgressBreakdown;
  onSelectQuestion: (index: number) => void;
}

type FilterTab = 'ALL' | QuestionCategory;

export default function QuestionNavigation({
  questions,
  currentIndex,
  answers,
  flagged,
  progress,
  onSelectQuestion,
}: QuestionNavigationProps) {
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = questions
    .map((q, index) => ({ q, index }))
    .filter(({ q }) => filter === 'ALL' || q.kategori === filter);

  const renderGridContent = (closeOnPick = false) => (
    <div className="flex flex-col space-y-4">
      <ExamProgress progress={progress} />

      {/* Category Filter Pills */}
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        {(['ALL', 'TWK', 'TIU', 'TKP'] as FilterTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-lg py-1.5 text-xs font-bold transition-colors ${
              filter === tab
                ? 'bg-white text-blue-700 shadow-2xs dark:bg-slate-700 dark:text-blue-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {tab === 'ALL' ? 'Semua' : tab}
          </button>
        ))}
      </div>

      {/* Question Number Grid */}
      <div className="cbt-scrollbar max-h-[340px] overflow-y-auto pr-1 lg:max-h-[400px]">
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-5">
          {visibleItems.map(({ q, index }) => {
            const isCurrent = index === currentIndex;
            const selectedAnswer = answers[q.id];
            const isAnswered = Boolean(selectedAnswer);
            const isFlagged = Boolean(flagged[q.id]);

            let buttonStyle =
              'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-blue-600';

            if (isFlagged) {
              buttonStyle =
                'border-amber-500 bg-amber-400 text-slate-950 hover:bg-amber-500 dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950';
            } else if (isAnswered) {
              buttonStyle =
                'border-blue-700 bg-blue-600 text-white hover:bg-blue-700 dark:border-blue-500 dark:bg-blue-600 dark:hover:bg-blue-500';
            }

            const activeRing = isCurrent
              ? 'ring-2 ring-blue-700 ring-offset-2 dark:ring-blue-400 dark:ring-offset-slate-900 font-extrabold scale-[1.03]'
              : 'font-bold';

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  onSelectQuestion(index);
                  if (closeOnPick) {
                    setMobileOpen(false);
                  }
                }}
                aria-label={`Soal nomor ${q.examNumber}${
                  isCurrent ? ', sedang aktif' : ''
                }${isFlagged ? ', ditandai ragu-ragu' : ''}${
                  isAnswered ? `, dijawab ${selectedAnswer}` : ', belum dijawab'
                }`}
                className={`relative flex h-10 flex-col items-center justify-center rounded-xl border text-xs transition-all focus:outline-none ${buttonStyle} ${activeRing}`}
              >
                <span>{q.examNumber}</span>
                {selectedAnswer && (
                  <span
                    className={`text-[9px] leading-none ${
                      isFlagged
                        ? 'font-extrabold text-slate-900'
                        : 'font-semibold text-blue-100'
                    }`}
                  >
                    {selectedAnswer}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-blue-600" />
          <span>Sudah Dijawab</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-amber-400" />
          <span>Ditandai (Ragu)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded border border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800" />
          <span>Belum Dijawab</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded border-2 border-blue-700 dark:border-blue-400" />
          <span>Sedang Aktif</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Right Panel */}
      <aside className="hidden lg:block">
        <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Navigasi Nomor Soal
            </h2>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              110 Soal
            </span>
          </div>
          {renderGridContent(false)}
        </div>
      </aside>

      {/* Mobile Floating Bottom Bar Trigger */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="text-xs">
            <span className="font-bold text-blue-700 dark:text-blue-400">
              {progress.answered}/{progress.total}
            </span>{' '}
            <span className="text-slate-600 dark:text-slate-400">Dijawab</span>
            {progress.flagged > 0 && (
              <span className="ml-2 font-semibold text-amber-600 dark:text-amber-400">
                &bull; {progress.flagged} Ragu
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <LayoutGrid className="h-4 w-4" />
            Daftar Soal (#{currentIndex + 1})
          </button>
        </div>
      </div>

      {/* Mobile Bottom Sheet Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/60 backdrop-blur-xs lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Daftar navigasi nomor soal"
        >
          <div
            className="flex-1"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Navigasi Nomor Soal
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ketuk nomor untuk berpindah langsung ke soal
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-slate-100 p-2 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                aria-label="Tutup daftar soal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {renderGridContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
