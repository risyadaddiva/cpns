'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckSquare,
  Clock,
  FileCheck2,
  Layers,
  Loader2,
  Play,
  User,
} from 'lucide-react';
import Navbar from '@/components/common/Navbar';
import ActiveSessionBanner from '@/components/common/ActiveSessionBanner';
import { useExam } from '@/context/ExamContext';

export default function ExamConfirmation() {
  const router = useRouter();
  const {
    isInitialized,
    isBankLoading,
    validationReport,
    setupDraft,
    startNewExamSession,
  } = useExam();

  const [agreed, setAgreed] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  useEffect(() => {
    if (!isInitialized) return;
    if (!setupDraft.participantName.trim()) {
      router.replace('/identitas');
      return;
    }
    if (!setupDraft.selectedPackage.trim()) {
      router.replace('/paket');
    }
  }, [isInitialized, setupDraft.participantName, setupDraft.selectedPackage, router]);

  if (
    !isInitialized ||
    !setupDraft.participantName.trim() ||
    !setupDraft.selectedPackage.trim()
  ) {
    return null;
  }

  const pkgSummary = validationReport?.packages[setupDraft.selectedPackage];

  const handleStartExam = async () => {
    if (!agreed || starting) return;
    setStarting(true);
    setStartError(null);
    try {
      await startNewExamSession();
      router.push('/ujian');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menginisialisasi sesi ujian.';
      setStartError(msg);
      setStarting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar currentStep="konfirmasi" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <ActiveSessionBanner />

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="mb-6 flex items-center gap-3.5 border-b border-slate-200 pb-5 dark:border-slate-800">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-700 text-white dark:bg-blue-600">
              <FileCheck2 className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Tahap 3 dari 3
              </span>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                Konfirmasi Kesiapan Ujian
              </h1>
            </div>
          </div>

          {/* Participant & Package Summary Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <User className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Nama Peserta
              </div>
              <p className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                {setupDraft.participantName}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Layers className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Paket yang Dipilih
              </div>
              <p className="mt-1.5 text-base font-bold text-blue-700 dark:text-blue-400">
                {setupDraft.selectedPackage}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <CheckSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Jumlah &amp; Komposisi Soal
              </div>
              <p className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                {pkgSummary?.totalQuestions ?? 110} Soal{' '}
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  ({pkgSummary?.countTWK ?? 30} TWK &bull; {pkgSummary?.countTIU ?? 35} TIU &bull;{' '}
                  {pkgSummary?.countTKP ?? 45} TKP)
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Durasi Pengerjaan
              </div>
              <p className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                100 Menit{' '}
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  (Keseluruhan 110 Soal)
                </span>
              </p>
            </div>
          </div>

          {/* Scoring System Table */}
          <div className="mt-6">
            <h2 className="mb-2.5 text-sm font-bold text-slate-900 dark:text-white">
              Ketentuan &amp; Sistem Penilaian
            </h2>
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Kategori</th>
                    <th className="px-4 py-2.5 font-semibold">Jumlah</th>
                    <th className="px-4 py-2.5 font-semibold">Aturan Skor</th>
                    <th className="px-4 py-2.5 font-semibold">Kosong</th>
                    <th className="px-4 py-2.5 font-semibold">Target Maks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  <tr>
                    <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-white">TWK</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">30 Soal</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      Benar = 5, Salah = 0
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">0</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                      150
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-white">TIU</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">35 Soal</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      Benar = 5, Salah = 0
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">0</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                      175
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-white">TKP</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">45 Soal</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      Bobot Opsi 1 s.d. 5 (Tanpa Salah)
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">0</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                      225
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Transparent TKP Data Validation Note if package has perlu_tinjau items */}
          {pkgSummary && !pkgSummary.isTkpDistributionFullyStandard && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p>
                <strong>Catatan Validasi Data ({setupDraft.selectedPackage}):</strong> Paket ini
                memiliki {pkgSummary.tkpValidCount} soal TKP berdistribusi standar penuh (1–5) dan{' '}
                {pkgSummary.tkpNeedsReviewCount} soal TKP berstatus{' '}
                <code className="font-mono">perlu_tinjau</code> (bobot tertinggi tetap 5 dengan
                beberapa opsi bawah bernilai duplikat sesuai data CSV asli).
              </p>
            </div>
          )}

          {/* Exam Instructions */}
          <ul className="mt-5 space-y-1.5 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
            <li>
              &bull; Urutan soal diacak secara terpisah pada masing-masing kategori (TWK, TIU, TKP)
              beserta urutan pilihan jawaban A–E.
            </li>
            <li>
              &bull; Waktu hitung mundur <strong>100:00</strong> dimulai segera setelah tombol{' '}
              <strong>Mulai Ujian</strong> ditekan dan tetap berjalan akurat meskipun halaman
              direfresh.
            </li>
            <li>
              &bull; Apabila waktu mencapai <strong>00:00</strong>, sistem secara otomatis
              mengumpulkan seluruh jawaban yang telah tersimpan.
            </li>
          </ul>

          {/* Agreement Checkbox */}
          <label
            htmlFor="exam-ready-checkbox"
            className={`mt-6 flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
              agreed
                ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/40'
            }`}
          >
            <input
              id="exam-ready-checkbox"
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
            />
            <span className="text-xs font-medium leading-relaxed text-slate-800 dark:text-slate-200 sm:text-sm">
              Saya telah memeriksa identitas, paket ujian, serta memahami ketentuan pengerjaan dan
              siap mengikuti simulasi ujian Tryout CPNS sekarang.
            </span>
          </label>

          {startError && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{startError}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex flex-col-reverse items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row">
            <Link
              href="/paket"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:w-auto"
            >
              <ArrowLeft className="h-4 w-4" />
              Ganti Paket Soal
            </Link>

            <button
              type="button"
              disabled={!agreed || starting || isBankLoading || (pkgSummary && !pkgSummary.canStartExam)}
              onClick={() => void handleStartExam()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-7 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-500/30 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:bg-blue-600 dark:hover:bg-blue-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 sm:w-auto"
            >
              {starting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyiapkan Soal...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  Mulai Ujian Sekarang
                </>
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
