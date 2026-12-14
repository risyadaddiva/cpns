'use client';

import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Flag,
  Send,
} from 'lucide-react';
import { OptionLetter, QuestionCategory, SessionQuestion } from '@/types/exam';
import AnswerOption from './AnswerOption';

interface QuestionCardProps {
  question: SessionQuestion;
  totalQuestions: number;
  selectedOption: OptionLetter | undefined;
  isFlagged: boolean;
  onSelectOption: (optionKey: OptionLetter) => void;
  onClearOption: () => void;
  onToggleFlag: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRequestFinish: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

const CATEGORY_TITLES: Record<QuestionCategory, string> = {
  TWK: 'Tes Wawasan Kebangsaan (TWK)',
  TIU: 'Tes Intelegensi Umum (TIU)',
  TKP: 'Tes Karakteristik Pribadi (TKP)',
};

type FontScale = 'sm' | 'md' | 'lg';

export default function QuestionCard({
  question,
  totalQuestions,
  selectedOption,
  isFlagged,
  onSelectOption,
  onClearOption,
  onToggleFlag,
  onPrev,
  onNext,
  onRequestFinish,
  hasPrev,
  hasNext,
}: QuestionCardProps) {
  const [fontScale, setFontScale] = useState<FontScale>('md');

  const questionFontClass =
    fontScale === 'sm'
      ? 'text-sm sm:text-base'
      : fontScale === 'lg'
        ? 'text-lg sm:text-xl'
        : 'text-base sm:text-lg';

  const optionFontClass =
    fontScale === 'sm'
      ? 'text-xs sm:text-sm'
      : fontScale === 'lg'
        ? 'text-base sm:text-lg'
        : 'text-sm sm:text-base';

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
      {/* Top Question Meta Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-lg bg-blue-700 px-2.5 py-1 text-xs font-extrabold text-white dark:bg-blue-600">
            Soal No. {question.examNumber} / {totalQuestions}
          </span>
          <span className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300">
            {CATEGORY_TITLES[question.kategori]}
          </span>
          {isFlagged && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
              <Flag className="h-3 w-3 fill-current" />
              Ditandai Ragu-ragu
            </span>
          )}
        </div>

        {/* Font size controls */}
        <div
          className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-800 dark:bg-slate-800/80"
          aria-label="Pengaturan ukuran huruf"
        >
          {(['sm', 'md', 'lg'] as FontScale[]).map((size, idx) => (
            <button
              key={size}
              type="button"
              onClick={() => setFontScale(size)}
              className={`rounded-md px-2 py-0.5 text-xs font-bold transition-colors ${
                fontScale === size
                  ? 'bg-white text-blue-700 shadow-2xs dark:bg-slate-700 dark:text-blue-300'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
              title={`Ukuran teks ${size === 'sm' ? 'kecil' : size === 'md' ? 'normal' : 'besar'}`}
            >
              {idx === 0 ? 'A-' : idx === 1 ? 'A' : 'A+'}
            </button>
          ))}
        </div>
      </div>

      {/* Question Body & Answer Options */}
      <div className="space-y-6 p-4 sm:p-6">
        <div className="space-y-4">
          {question.soal && (
            <div
              className={`font-medium leading-relaxed text-slate-900 dark:text-slate-100 ${questionFontClass}`}
            >
              {question.soal}
            </div>
          )}
          {question.soalImage && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-950">
              <img
                src={question.soalImage}
                alt={`Gambar soal nomor ${question.examNumber}`}
                className="mx-auto max-h-80 w-auto rounded-xl object-contain"
              />
            </div>
          )}
        </div>

        <div className="space-y-2.5" role="radiogroup" aria-label={`Pilihan jawaban soal nomor ${question.examNumber}`}>
          {question.options.map((opt) => (
            <AnswerOption
              key={opt.displayKey}
              option={opt}
              isSelected={selectedOption === opt.displayKey}
              onSelect={onSelectOption}
              fontSizeClass={optionFontClass}
            />
          ))}
        </div>

        {selectedOption && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClearOption}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Eraser className="h-3.5 w-3.5" />
              Kosongkan Pilihan ({selectedOption})
            </button>
          </div>
        )}
      </div>

      {/* Bottom Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/60 sm:px-6">
        <button
          type="button"
          onClick={onPrev}
          disabled={!hasPrev}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:text-sm"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Sebelumnya</span>
        </button>

        <button
          type="button"
          onClick={onToggleFlag}
          aria-pressed={isFlagged}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
            isFlagged
              ? 'border-amber-500 bg-amber-500 text-white shadow-2xs hover:bg-amber-600 dark:border-amber-500 dark:bg-amber-600'
              : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700/80 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950'
          }`}
        >
          <Flag className={`h-4 w-4 ${isFlagged ? 'fill-current' : ''}`} />
          <span>{isFlagged ? 'Ditandai' : 'Ragu-ragu'}</span>
        </button>

        {hasNext ? (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 sm:text-sm"
          >
            <span>Selanjutnya</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onRequestFinish}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 sm:text-sm"
          >
            <Send className="h-4 w-4" />
            <span>Kumpulkan Ujian</span>
          </button>
        )}
      </div>
    </div>
  );
}
