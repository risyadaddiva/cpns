'use client';

import React from 'react';
import { Layers, Send, User } from 'lucide-react';
import AppLogo from '@/components/common/AppLogo';
import ThemeToggle from '@/components/common/ThemeToggle';
import CountdownTimer from './CountdownTimer';

interface ExamHeaderProps {
  participantName: string;
  packageName: string;
  endTime: number;
  onTimeExpired: () => void;
  onRequestFinish: () => void;
  isSubmitting: boolean;
}

export default function ExamHeader({
  participantName,
  packageName,
  endTime,
  onTimeExpired,
  onRequestFinish,
  isSubmitting,
}: ExamHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
        {/* Left: App Identity & Participant Info */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <div className="shrink-0">
            <AppLogo subtitle="" size="sm" />
          </div>

          <div className="hidden h-7 w-px bg-slate-200 dark:bg-slate-800 md:block" />

          <div className="hidden min-w-0 flex-col md:flex">
            <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              <User className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
              <span className="max-w-[200px] truncate lg:max-w-[280px]">{participantName}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Layers className="h-3 w-3 shrink-0 text-blue-600 dark:text-blue-400" />
              <span>{packageName} &bull; 110 Soal SKD</span>
            </div>
          </div>
        </div>

        {/* Right: Timer, ThemeToggle, Finish Button */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <CountdownTimer
            endTime={endTime}
            onTimeExpired={onTimeExpired}
            isSubmitting={isSubmitting}
          />

          <ThemeToggle compact />

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onRequestFinish}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3 py-2 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500 sm:px-4 sm:py-2.5 sm:text-sm"
          >
            <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Akhiri Ujian</span>
            <span className="sm:hidden">Selesai</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile Participant Bar */}
      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-300 md:hidden">
        <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
          {participantName}
        </span>
        <span className="shrink-0 font-semibold text-blue-700 dark:text-blue-400">
          {packageName}
        </span>
      </div>
    </header>
  );
}
