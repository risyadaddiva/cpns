'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileWarning,
  X,
} from 'lucide-react';
import { BankValidationReport } from '@/types/exam';

interface ValidationReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: BankValidationReport | null;
}

export default function ValidationReportModal({
  isOpen,
  onClose,
  report,
}: ValidationReportModalProps) {
  const [selectedPkg, setSelectedPkg] = useState<string>('ALL');

  const filteredIssues = useMemo(() => {
    if (!report) return [];
    if (selectedPkg === 'ALL') return report.allTkpIssues;
    return report.packages[selectedPkg]?.tkpIssues ?? [];
  }, [report, selectedPkg]);

  if (!isOpen || !report) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="validation-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="validation-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Laporan Validasi Bank Soal CSV (Developer Diagnostics)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sumber: <code className="font-mono">Bank_Soal_CPNS_Normalisasi.csv</code> ({report.totalRows} baris soal)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Tutup modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="cbt-scrollbar flex-1 space-y-5 overflow-y-auto p-5">
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Struktur & Kunci TWK/TIU
              </p>
              <div className="mt-1 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {report.isBankStructurallyValid ? 'Valid (5 Paket × 110 Soal)' : 'Perlu Perbaikan'}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                30 TWK + 35 TIU + 45 TKP lengkap per paket
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                Soal TKP Distribusi Valid (1-5)
              </p>
              <p className="mt-1 text-lg font-bold text-emerald-900 dark:text-emerald-200">
                {report.totalTkpValid} / {report.totalTkpQuestions} Soal
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-400">
                Memiliki skor lengkap tepat 1, 2, 3, 4, 5
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/30">
              <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                Soal TKP Perlu Tinjau
              </p>
              <p className="mt-1 text-lg font-bold text-amber-900 dark:text-amber-200">
                {report.totalTkpNeedsReview} / {report.totalTkpQuestions} Soal
              </p>
              <p className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-400">
                Terdapat skor duplikat / distribusi 1-5 belum lengkap
              </p>
            </div>
          </div>

          {/* Warning explanation */}
          {report.hasTkpDistributionWarnings && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="space-y-1">
                  <p className="font-bold">
                    Catatan Validasi Pengembang: Distribusi Skor TKP Belum Seluruhnya Memenuhi Standar 1-5
                  </p>
                  <p>
                    Sesuai aturan integritas data aplikasi, sistem <strong>tidak mengarang atau mengubah skor pengganti</strong>. Seluruh skor pada CSV tetap dipertahankan apa adanya selama penilaian berlangsung. Setiap paket saat ini memiliki 11 soal TKP berdistribusi standar (1, 2, 3, 4, 5) dan 34 soal TKP berstatus <code className="rounded bg-amber-100 px-1 py-0.5 font-mono dark:bg-amber-900/60">perlu_tinjau</code> (memiliki skor tertinggi 5 namun terdapat skor bawah duplikat seperti 1 atau 2 serta belum memiliki opsi bernilai 4).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Package Summary Table */}
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Ringkasan Per Paket Ujian
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Paket</th>
                    <th className="px-3 py-2.5 font-semibold">TWK / TIU / TKP</th>
                    <th className="px-3 py-2.5 font-semibold">TKP Valid (1-5)</th>
                    <th className="px-3 py-2.5 font-semibold">TKP Perlu Tinjau</th>
                    <th className="px-3 py-2.5 font-semibold">Skor Maks Aktual CSV</th>
                    <th className="px-3 py-2.5 font-semibold">Status Distribusi TKP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {report.packageNames.map((pkgName) => {
                    const pkg = report.packages[pkgName];
                    return (
                      <tr
                        key={pkgName}
                        className="bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/60"
                      >
                        <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-white">
                          {pkg.paket}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                          {pkg.countTWK} / {pkg.countTIU} / {pkg.countTKP} ({pkg.totalQuestions})
                        </td>
                        <td className="px-3 py-2.5 font-medium text-emerald-700 dark:text-emerald-400">
                          {pkg.tkpValidCount} soal
                        </td>
                        <td className="px-3 py-2.5 font-medium text-amber-700 dark:text-amber-400">
                          {pkg.tkpNeedsReviewCount} soal
                        </td>
                        <td className="px-3 py-2.5 text-slate-700 dark:text-slate-300">
                          TKP {pkg.actualMaxTkpScore} (Total {pkg.actualMaxTotalScore})
                        </td>
                        <td className="px-3 py-2.5">
                          {pkg.isTkpDistributionFullyStandard ? (
                            <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              Memenuhi Standar 1-5
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                              Belum Standar Penuh ({pkg.tkpNeedsReviewCount} duplikat)
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Problematic TKP Questions List */}
          <div>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <FileWarning className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Daftar Paket & Nomor Soal TKP Bermasalah ({filteredIssues.length} Soal)
                </h3>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedPkg('ALL')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    selectedPkg === 'ALL'
                      ? 'bg-blue-700 text-white dark:bg-blue-600'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Semua ({report.allTkpIssues.length})
                </button>
                {report.packageNames.map((pkgName) => (
                  <button
                    key={pkgName}
                    type="button"
                    onClick={() => setSelectedPkg(pkgName)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                      selectedPkg === pkgName
                        ? 'bg-blue-700 text-white dark:bg-blue-600'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {pkgName} ({report.packages[pkgName]?.tkpIssues.length ?? 0})
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Paket</th>
                    <th className="px-3 py-2 font-semibold">No.</th>
                    <th className="px-3 py-2 font-semibold">Skor CSV (A/B/C/D/E)</th>
                    <th className="px-3 py-2 font-semibold">Temuan Validasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredIssues.map((issue) => (
                    <tr
                      key={`${issue.paket}-${issue.nomor}`}
                      className="bg-white dark:bg-slate-900"
                    >
                      <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900 dark:text-white">
                        {issue.paket}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-blue-700 dark:text-blue-400">
                        #{issue.nomor}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-700 dark:text-slate-300">
                        A:{issue.scores.A ?? '-'} | B:{issue.scores.B ?? '-'} | C:
                        {issue.scores.C ?? '-'} | D:{issue.scores.D ?? '-'} | E:
                        {issue.scores.E ?? '-'}
                      </td>
                      <td className="px-3 py-2 text-amber-700 dark:text-amber-300">
                        {issue.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Tutup Laporan
          </button>
        </div>
      </div>
    </div>
  );
}
