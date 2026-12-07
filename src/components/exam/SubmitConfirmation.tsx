'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Flag, HelpCircle, Loader2, Send, X } from 'lucide-react';
import { ProgressBreakdown } from '@/lib/answerManager';

interface SubmitConfirmationProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmSubmit: () => void;
  progress: ProgressBreakdown;
  isSubmitting: boolean;
}

export default function SubmitConfirmation({
  isOpen,
  onClose,
  onConfirmSubmit,
  progress,
  isSubmitting,
}: SubmitConfirmationProps) {
  if (!isOpen) return null;

  const hasWarnings = progress.unanswered > 0 || progress.flagged > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-confirm-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2
            id="submit-confirm-title"
            className="text-base font-bold text-slate-900 dark:text-white"
          >
            Konfirmasi Akhiri Ujian
          </h2>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Batal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Periksa kembali ringkasan pengerjaan Anda sebelum mengumpulkan ujian. Setelah
            dikumpulkan, jawaban tidak dapat diubah lagi.
          </p>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 dark:border-blue-900/60 dark:bg-blue-950/40">
              <CheckCircle2 className="mx-auto h-4 w-4 text-blue-600 dark:text-blue-400" />
              <p className="mt-1 text-lg font-extrabold text-blue-800 dark:text-blue-200">
                {progress.answered}
              </p>
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Dijawab
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
              <HelpCircle className="mx-auto h-4 w-4 text-slate-500" />
              <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                {progress.unanswered}
              </p>
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Kosong
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/60 dark:bg-amber-950/40">
              <Flag className="mx-auto h-4 w-4 text-amber-600 dark:text-amber-400" />
              <p className="mt-1 text-lg font-extrabold text-amber-800 dark:text-amber-200">
                {progress.flagged}
              </p>
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Ditandai
              </p>
            </div>
          </div>

          {hasWarnings && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="space-y-0.5">
                {progress.unanswered > 0 && (
                  <p>
                    &bull; Masih terdapat <strong>{progress.unanswered} soal</strong> yang belum
                    dijawab (bernilai 0 poin).
                  </p>
                )}
                {progress.flagged > 0 && (
                  <p>
                    &bull; Terdapat <strong>{progress.flagged} soal</strong> yang masih ditandai
                    ragu-ragu.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900/80">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:text-sm"
          >
            Periksa Kembali
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirmSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500 sm:text-sm"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Mengumpulkan...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Ya, Kumpulkan Ujian
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
