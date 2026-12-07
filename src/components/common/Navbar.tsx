'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Database } from 'lucide-react';
import AppLogo from './AppLogo';
import ThemeToggle from './ThemeToggle';
import ValidationReportModal from './ValidationReportModal';
import { useExam } from '@/context/ExamContext';

interface NavbarProps {
  currentStep?: 'landing' | 'identitas' | 'paket' | 'konfirmasi' | 'hasil';
}

export default function Navbar({ currentStep = 'landing' }: NavbarProps) {
  const { validationReport } = useExam();
  const [reportOpen, setReportOpen] = useState(false);

  const steps = [
    { key: 'identitas', label: '1. Identitas' },
    { key: 'paket', label: '2. Pilih Paket' },
    { key: 'konfirmasi', label: '3. Konfirmasi' },
  ] as const;

  const showStepper =
    currentStep === 'identitas' || currentStep === 'paket' || currentStep === 'konfirmasi';

  return (
    <>
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="focus:outline-none">
            <AppLogo />
          </Link>

          {showStepper && (
            <nav
              aria-label="Tahapan persiapan ujian"
              className="hidden items-center gap-2 md:flex"
            >
              {steps.map((step, idx) => {
                const activeIdx = steps.findIndex((s) => s.key === currentStep);
                const isActive = step.key === currentStep;
                const isCompleted = idx < activeIdx;

                return (
                  <React.Fragment key={step.key}>
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-blue-700 text-white dark:bg-blue-600'
                          : isCompleted
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {step.label}
                    </span>
                    {idx < steps.length - 1 && (
                      <span className="h-px w-4 bg-slate-300 dark:bg-slate-700" />
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          )}

          <div className="flex items-center gap-2">
            {validationReport && (
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                  validationReport.hasTkpDistributionWarnings
                    ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                }`}
                title="Lihat Laporan Validasi Bank Soal CSV (Developer)"
              >
                <Database className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Validasi CSV</span>
                {validationReport.hasTkpDistributionWarnings ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                )}
              </button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <ValidationReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        report={validationReport}
      />
    </>
  );
}
