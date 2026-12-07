'use client';

import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface AppLogoProps {
  subtitle?: string;
  size?: 'sm' | 'md';
}

export default function AppLogo({
  subtitle = 'Computer Assisted Test Simulation',
  size = 'md',
}: AppLogoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`flex items-center justify-center rounded-xl bg-blue-700 text-white shadow-sm dark:bg-blue-600 ${
          size === 'sm' ? 'h-9 w-9' : 'h-10 w-10'
        }`}
      >
        <ShieldCheck className={size === 'sm' ? 'h-5 w-5' : 'h-5 w-5'} />
      </div>
      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-bold tracking-tight text-slate-900 dark:text-white ${
              size === 'sm' ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
            }`}
          >
            CBT <span className="text-blue-700 dark:text-blue-400">CPNS</span>
          </span>
          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
            CAT SKD
          </span>
        </div>
        {subtitle && (
          <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
