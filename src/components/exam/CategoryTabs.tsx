'use client';

import React from 'react';
import { QuestionCategory } from '@/types/exam';
import { ProgressBreakdown } from '@/lib/answerManager';

interface CategoryTabsProps {
  activeCategory: QuestionCategory;
  progress: ProgressBreakdown;
  onSelectCategory: (category: QuestionCategory, firstQuestionIndex: number) => void;
}

const CATEGORY_META: Array<{
  key: QuestionCategory;
  label: string;
  fullName: string;
}> = [
  { key: 'TWK', label: 'TWK', fullName: 'Wawasan Kebangsaan' },
  { key: 'TIU', label: 'TIU', fullName: 'Intelegensi Umum' },
  { key: 'TKP', label: 'TKP', fullName: 'Karakteristik Pribadi' },
];

export default function CategoryTabs({
  activeCategory,
  progress,
  onSelectCategory,
}: CategoryTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Kategori soal ujian"
      className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
    >
      {CATEGORY_META.map((cat) => {
        const info = progress.byCategory[cat.key];
        const isActive = activeCategory === cat.key;

        return (
          <button
            key={cat.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => {
              if (info.firstIndex >= 0) {
                onSelectCategory(cat.key, info.firstIndex);
              }
            }}
            className={`flex flex-col items-center justify-center rounded-xl px-2.5 py-2 text-center transition-all sm:flex-row sm:justify-between sm:px-3.5 sm:py-2.5 ${
              isActive
                ? 'bg-blue-700 text-white shadow-2xs dark:bg-blue-600'
                : 'bg-transparent text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-extrabold sm:text-sm">{cat.label}</span>
              <span
                className={`hidden text-xs lg:inline ${
                  isActive ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                &bull; {cat.fullName}
              </span>
            </div>

            <span
              className={`mt-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold sm:mt-0 ${
                isActive
                  ? 'bg-blue-800/80 text-blue-50 dark:bg-blue-800'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {info.answered}/{info.total}
            </span>
          </button>
        );
      })}
    </div>
  );
}
