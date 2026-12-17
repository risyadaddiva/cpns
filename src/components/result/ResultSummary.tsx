'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Home,
  Layers,
  Printer,
  RotateCcw,
  User,
} from 'lucide-react';
import Navbar from '@/components/common/Navbar';
import { useExam } from '@/context/ExamContext';
import { STANDARD_MAX_SCORES } from '@/types/exam';
import ScoreCard from './ScoreCard';
import DiscussionView from './DiscussionView';
import PassingScoreSummary from './PassingScoreSummary';

function formatDateTimeId(timestampMs: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(new Date(timestampMs));
  } catch {
    return new Date(timestampMs).toLocaleString('id-ID');
  }
}

function formatDurationHuman(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs} detik`;
  return `${mins} menit ${secs} detik`;
}

export default function ResultSummary() {
  const router = useRouter();
  const {
    isInitialized,
    examResult,
    activeSession,
    clearFinishedResultAndGoHome,
    prepareRepeatTryout,
  } = useExam();

  const [showDiscussion, setShowDiscussion] = useState(false);

  useEffect(() => {
    if (!isInitialized) return;
    if (!examResult) {
      if (activeSession) {
        router.replace('/ujian');
      } else {
        router.replace('/');
      }
    }
  }, [isInitialized, examResult, activeSession, router]);

  if (!isInitialized || !examResult) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Memuat ringkasan hasil ujian...
      </div>
    );
  }

  const { stats } = examResult;

  const handleToggleDiscussion = () => {
    const next = !showDiscussion;
    setShowDiscussion(next);
    if (next) {
      window.setTimeout(() => {
        document
          .getElementById('pembahasan-section')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  };

  const handleRepeatTryout = () => {
    prepareRepeatTryout();
    router.push('/paket');
  };

  const handleBackHome = () => {
    clearFinishedResultAndGoHome();
    router.push('/');
  };

  const handlePrint = () => {
    window.print();
  };

  const visualBars = [
    {
      label: 'TWK (Tes Wawasan Kebangsaan)',
      score: examResult.scoreTWK,
      max: STANDARD_MAX_SCORES.TWK,
      color: 'bg-blue-700 dark:bg-blue-500',
    },
    {
      label: 'TIU (Tes Intelegensi Umum)',
      score: examResult.scoreTIU,
      max: STANDARD_MAX_SCORES.TIU,
      color: 'bg-blue-600 dark:bg-blue-400',
    },
    {
      label: 'TKP (Tes Karakteristik Pribadi)',
      score: examResult.scoreTKP,
      max: STANDARD_MAX_SCORES.TKP,
      color: 'bg-blue-500 dark:bg-sky-400',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar currentStep="hasil" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {/* Top Result Header & Identity Card */}
        <section className="print-card rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 md:flex-row md:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-700 text-white dark:bg-blue-600">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  Laporan Hasil Simulasi CBT SKD CPNS
                </span>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                  Ringkasan Nilai &amp; Evaluasi
                </h1>
              </div>
            </div>

            <div>
              {examResult.completionType === 'manual' ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Status: Selesai Manual
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300">
                  <Clock className="h-4 w-4" />
                  Status: Auto Submit (Waktu Habis)
                </span>
              )}
            </div>
          </div>

          {/* Participant Identity Grid */}
          <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <User className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                Nama Peserta
              </div>
              <p className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">
                {examResult.participantName}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Layers className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                Paket Ujian
              </div>
              <p className="mt-1 text-sm font-bold text-blue-700 dark:text-blue-400">
                {examResult.packageName}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Calendar className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                Waktu Penyelesaian
              </div>
              <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {formatDateTimeId(examResult.submittedAt)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                Durasi Pengerjaan
              </div>
              <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {formatDurationHuman(examResult.durationUsedSeconds)}
              </p>
            </div>
          </div>

          {/* Action Buttons Bar */}
          <div className="no-print mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <button
              type="button"
              onClick={handleToggleDiscussion}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <BookOpen className="h-4 w-4" />
              {showDiscussion ? 'Tutup Pembahasan' : 'Lihat Pembahasan'}
            </button>

            <button
              type="button"
              onClick={handleRepeatTryout}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-800 transition-colors hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200 dark:hover:bg-blue-950"
            >
              <RotateCcw className="h-4 w-4" />
              Ulangi Tryout
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Printer className="h-4 w-4" />
              Cetak Hasil
            </button>

            <button
              type="button"
              onClick={handleBackHome}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 sm:ml-auto"
            >
              <Home className="h-4 w-4" />
              Kembali ke Beranda
            </button>
          </div>
        </section>

        {/* Score Summary Cards */}
        <div className="mt-6">
          <PassingScoreSummary
            scoreTWK={examResult.scoreTWK}
            scoreTIU={examResult.scoreTIU}
            scoreTKP={examResult.scoreTKP}
            totalScore={examResult.totalScore}
            isPassed={examResult.isPassed}
          />
        </div>
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <ScoreCard
            title="Nilai TWK"
            subtitle="Tes Wawasan Kebangsaan"
            score={examResult.scoreTWK}
            maxScore={STANDARD_MAX_SCORES.TWK}
            footnote={`${stats.twkCorrect} Benar × 5 Poin`}
          />
          <ScoreCard
            title="Nilai TIU"
            subtitle="Tes Intelegensi Umum"
            score={examResult.scoreTIU}
            maxScore={STANDARD_MAX_SCORES.TIU}
            footnote={`${stats.tiuCorrect} Benar × 5 Poin`}
          />
          <ScoreCard
            title="Nilai TKP"
            subtitle="Tes Karakteristik Pribadi"
            score={examResult.scoreTKP}
            maxScore={STANDARD_MAX_SCORES.TKP}
            footnote={`${stats.tkpAnswered} dari 45 Soal Dijawab`}
          />
          <ScoreCard
            title="Total Nilai SKD"
            subtitle="Akumulasi TWK + TIU + TKP"
            score={examResult.totalScore}
            maxScore={STANDARD_MAX_SCORES.TOTAL}
            highlight
            footnote={`Total Terjawab: ${stats.totalAnswered}/${stats.totalQuestions} Soal`}
          />
        </section>

        {/* Visualization & Detailed Statistics Grid */}
        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Score Visualization Chart */}
          <div className="print-card rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Visualisasi Capaian Nilai
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Proporsi perolehan skor terhadap nilai maksimal setiap kategori
            </p>

            <div className="mt-5 space-y-5">
              {visualBars.map((bar) => {
                const ratio = bar.max > 0 ? Math.min(100, (bar.score / bar.max) * 100) : 0;
                return (
                  <div key={bar.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {bar.label}
                      </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {bar.score} / {bar.max} ({Math.round(ratio)}%)
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${bar.color}`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {/* TKP Point Distribution Mini Chart */}
              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                <p className="mb-2.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                  Distribusi Perolehan Bobot Opsi TKP
                </p>
                <div className="grid grid-cols-5 gap-2 text-center text-xs">
                  {([5, 4, 3, 2, 1] as const).map((pt) => (
                    <div
                      key={pt}
                      className="rounded-xl border border-slate-200 bg-slate-50 py-2 dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Poin {pt}
                      </span>
                      <span className="text-sm font-extrabold text-blue-700 dark:text-blue-400">
                        {stats.tkpPointCounts[pt]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Statistics Table */}
          <div className="print-card rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Statistik Pengerjaan Rinci
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Rekapitulasi jawaban benar, salah, tidak dijawab, dan akumulasi skor TKP
            </p>

            {/* Overall Answered vs Unanswered */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                <span className="text-xs text-slate-500 dark:text-slate-400">Total Soal</span>
                <p className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                  {stats.totalQuestions} Soal
                </p>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3 dark:border-blue-900/60 dark:bg-blue-950/30">
                <span className="text-xs text-blue-800 dark:text-blue-300">Soal Dijawab</span>
                <p className="mt-0.5 text-lg font-extrabold text-blue-800 dark:text-blue-200">
                  {stats.totalAnswered} Soal
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50 sm:col-span-1">
                <span className="text-xs text-slate-500 dark:text-slate-400">Tidak Dijawab</span>
                <p className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                  {stats.totalUnanswered} Soal
                </p>
              </div>
            </div>

            {/* Breakdown per category */}
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">Kategori</th>
                    <th className="px-3.5 py-2.5 font-semibold">Dijawab</th>
                    <th className="px-3.5 py-2.5 font-semibold">Kosong</th>
                    <th className="px-3.5 py-2.5 font-semibold">Rincian Evaluasi</th>
                    <th className="px-3.5 py-2.5 text-right font-semibold">Total Skor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  <tr>
                    <td className="px-3.5 py-3 font-bold text-slate-900 dark:text-white">TWK</td>
                    <td className="px-3.5 py-3 text-slate-700 dark:text-slate-300">
                      {stats.twkAnswered}
                    </td>
                    <td className="px-3.5 py-3 text-slate-500">{stats.twkUnanswered}</td>
                    <td className="px-3.5 py-3">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {stats.twkCorrect} Benar
                      </span>{' '}
                      &bull;{' '}
                      <span className="font-semibold text-red-600 dark:text-red-400">
                        {stats.twkWrong} Salah
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {examResult.scoreTWK} / 150
                    </td>
                  </tr>

                  <tr>
                    <td className="px-3.5 py-3 font-bold text-slate-900 dark:text-white">TIU</td>
                    <td className="px-3.5 py-3 text-slate-700 dark:text-slate-300">
                      {stats.tiuAnswered}
                    </td>
                    <td className="px-3.5 py-3 text-slate-500">{stats.tiuUnanswered}</td>
                    <td className="px-3.5 py-3">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {stats.tiuCorrect} Benar
                      </span>{' '}
                      &bull;{' '}
                      <span className="font-semibold text-red-600 dark:text-red-400">
                        {stats.tiuWrong} Salah
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {examResult.scoreTIU} / 175
                    </td>
                  </tr>

                  <tr>
                    <td className="px-3.5 py-3 font-bold text-slate-900 dark:text-white">TKP</td>
                    <td className="px-3.5 py-3 text-slate-700 dark:text-slate-300">
                      {stats.tkpAnswered}
                    </td>
                    <td className="px-3.5 py-3 text-slate-500">{stats.tkpUnanswered}</td>
                    <td className="px-3.5 py-3 text-slate-600 dark:text-slate-300">
                      Akumulasi skor opsi (Skala 1–5)
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {examResult.scoreTKP} / 225
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {!examResult.isTkpDistributionFullyStandard && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Catatan Data CSV: Terdapat {examResult.tkpNeedsReviewCount} soal TKP pada{' '}
                  {examResult.packageName} berstatus <code className="font-mono">perlu_tinjau</code>{' '}
                  (distribusi skor opsi memiliki duplikat pada nilai bawah; batas skor tertinggi
                  aktual paket ini dari CSV adalah {examResult.actualMaxTKP}).
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Discussion Section (Shown only after exam completion when toggled) */}
        {showDiscussion && (
          <DiscussionView
            details={examResult.details}
            onClose={() => setShowDiscussion(false)}
          />
        )}
      </main>
    </div>
  );
}
