'use client';

import React from 'react';
import { ExamOptionDisplay, OptionLetter } from '@/types/exam';

interface AnswerOptionProps {
  option: ExamOptionDisplay;
  isSelected: boolean;
  onSelect: (displayKey: OptionLetter) => void;
  fontSizeClass?: string;
}

export default function AnswerOption({
  option,
  isSelected,
  onSelect,
  fontSizeClass = 'text-sm sm:text-base',
}: AnswerOptionProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(option.displayKey)}
      aria-pressed={isSelected}
      className={`group flex w-full items-start gap-3.5 rounded-xl border p-3.5 text-left transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/40 sm:p-4 ${
        isSelected
          ? 'border-blue-600 bg-blue-50/90 shadow-2xs ring-1 ring-blue-600 dark:border-blue-500 dark:bg-blue-950/50 dark:ring-blue-500'
          : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800 dark:hover:bg-slate-800/70'
      }`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold transition-colors ${
          isSelected
            ? 'bg-blue-700 text-white dark:bg-blue-600'
            : 'border border-slate-300 bg-slate-50 text-slate-700 group-hover:border-blue-400 group-hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:border-blue-600 dark:group-hover:text-blue-400'
        }`}
      >
        {option.displayKey}
      </span>

      <div className="flex flex-1 flex-col gap-2.5 pt-1">
        {option.text && (
          <span
            className={`leading-relaxed ${fontSizeClass} ${
              isSelected
                ? 'font-semibold text-blue-950 dark:text-blue-100'
                : 'font-normal text-slate-800 dark:text-slate-200'
            }`}
          >
            {option.text}
          </span>
        )}
        {option.imageUrl && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-700 dark:bg-slate-950">
            <img
              src={option.imageUrl}
              alt={`Gambar pilihan ${option.displayKey}`}
              className="max-h-48 w-auto rounded-lg object-contain"
            />
          </div>
        )}
      </div>
    </button>
  );
}
