'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import Navbar from '@/components/common/Navbar';
import ActiveSessionBanner from '@/components/common/ActiveSessionBanner';
import ValidationReportModal from '@/components/common/ValidationReportModal';
import { useExam } from '@/context/ExamContext';

const DEFAULT_PACKAGES = ['Paket 1', 'Paket 2', 'Paket 3', 'Paket 4', 'Paket 5'];

export default function PackageSelector() {
  const router = useRouter();
  const {
    isInitialized,
    isBankLoading,
    bankError,
    validationReport,
    setupDraft,
    updateSelectedPackage,
    reloadQuestionBank,
  } = useExam();

  const [selected, setSelected] = useState<string>('');
  const [reportModalOpen, setReportModalOpen] = useState(false);

  useEffect(() => {
    if (!isInitialized) return;
    if (!setupDraft.participantName.trim()) {
      router.replace('/identitas');
      return;
    }
    if (setupDraft.selectedPackage) {
      setSelected(setupDraft.selectedPackage);
    }
  }, [isInitialized, setupDraft.participantName, setupDraft.selectedPackage, router]);

  const packagesToRender =
    validationReport && validationReport.packageNames.length > 0
      ? validationReport.packageNames
      : DEFAULT_PACKAGES;

  const handleSelectPackage = (pkgName: string) => {
    setSelected(pkgName);
    updateSelectedPackage(pkgName);
  };

  const handleContinue = () => {
    if (!selected) return;
    updateSelectedPackage(selected);
    router.push('/konfirmasi');
  };

  if (!isInitialized || !setupDraft.participantName.trim()) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar currentStep="paket" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <ActiveSessionBanner />

        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Tahap 2 dari 3 &bull; Peserta: {setupDraft.participantName}
            </span>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Pilih Paket Simulasi Ujian
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Pilih satu paket soal di bawah ini untuk sesi ujian Anda. Setiap paket terdiri atas
              110 soal tervalidasi.
            </p>
          </div>
        </div>

        {isBankLoading && (
          <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            <span>Memuat dan memvalidasi bank soal CSV...</span>
          </div>
        )}

        {bankError && !isBankLoading && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
            <p className="font-bold">Gagal Memuat Bank Soal CSV</p>
            <p className="mt-1 text-xs">{bankError}</p>
            <button
              type="button"
              onClick={() => void reloadQuestionBank()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba Muat Ulang
            </button>
          </div>
        )}

        {!isBankLoading && !bankError && (
          <>
            {/* Developer TKP Validation Notice */}
            {validationReport?.hasTkpDistributionWarnings && (
              <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200 sm:flex-row sm:items-center">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <p>
                    <strong>Info Validasi Data CSV (Pengembang):</strong> Terdapat{' '}
                    {validationReport.totalTkpValid} soal TKP berdistribusi standar penuh (1–5) dan{' '}
                    {validationReport.totalTkpNeedsReview} soal TKP berstatus{' '}
                    <code className="font-mono">perlu_tinjau</code> (skor duplikat). Skor asli CSV
                    tetap dipertahankan tanpa rekayasa nilai.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  className="shrink-0 self-start rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800 sm:self-center"
                >
                  Lihat Detail Laporan
                </button>
              </div>
            )}

            {/* 5 Package Cards Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {packagesToRender.map((pkgName, idx) => {
                const summary = validationReport?.packages[pkgName];
                const isSelected = selected === pkgName;
                const isDisabled = summary ? !summary.canStartExam : false;

                const twkCount = summary?.countTWK ?? 30;
                const tiuCount = summary?.countTIU ?? 35;
                const tkpCount = summary?.countTKP ?? 45;
                const totalCount = summary?.totalQuestions ?? 110;

                return (
                  <div
                    key={pkgName}
                    onClick={() => {
                      if (!isDisabled) handleSelectPackage(pkgName);
                    }}
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={isDisabled ? -1 : 0}
                    onKeyDown={(e) => {
                      if (!isDisabled && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        handleSelectPackage(pkgName);
                      }
                    }}
                    className={`group relative flex cursor-pointer flex-col justify-between rounded-2xl border p-5 transition-all focus:outline-none focus:ring-3 focus:ring-blue-500/30 ${
                      isDisabled
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-60 dark:border-slate-800 dark:bg-slate-900/40'
                        : isSelected
                          ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-600 dark:border-blue-500 dark:bg-blue-950/30 dark:ring-blue-500'
                          : 'border-slate-200 bg-white shadow-2xs hover:border-blue-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-11 w-11 items-center justify-center rounded-xl text-sm font-extrabold transition-colors ${
                              isSelected
                                ? 'bg-blue-700 text-white dark:bg-blue-600'
                                : 'bg-blue-50 text-blue-700 group-hover:bg-blue-100 dark:bg-slate-800 dark:text-blue-400'
                            }`}
                          >
                            P{idx + 1}
                          </div>
                          <div>
                            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                              {pkgName}
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Simulasi SKD Terpadu
                            </p>
                          </div>
                        </div>

                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                            isSelected
                              ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-500'
                              : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800'
                          }`}
                        >
                          {isSelected && <CheckCircle2 className="h-4 w-4" />}
                        </div>
                      </div>

                      {/* Composition Pills */}
                      <div className="mt-5 grid grid-cols-3 gap-2">
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-2 text-center dark:border-slate-800 dark:bg-slate-800/70">
                          <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            TWK
                          </span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {twkCount} Soal
                          </span>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-2 text-center dark:border-slate-800 dark:bg-slate-800/70">
                          <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            TIU
                          </span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {tiuCount} Soal
                          </span>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-2 text-center dark:border-slate-800 dark:bg-slate-800/70">
                          <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            TKP
                          </span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {tkpCount} Soal
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-3.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                        <Layers className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                        Total {totalCount} Soal
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                        100 Menit
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Navigation */}
            <div className="mt-8 flex flex-col-reverse items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:px-6">
              <Link
                href="/identitas"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" />
                Ubah Nama Peserta
              </Link>

              <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
                {selected && (
                  <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                    Terpilih: {selected} (110 Soal)
                  </span>
                )}
                <button
                  type="button"
                  disabled={!selected}
                  onClick={handleContinue}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:bg-blue-600 dark:hover:bg-blue-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 sm:w-auto"
                >
                  Lanjut ke Konfirmasi
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      <ValidationReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        report={validationReport}
      />
    </div>
  );
}
