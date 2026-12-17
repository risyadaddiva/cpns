'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Home,
  Layers,
  Loader2,
  Printer,
  RotateCcw,
  User,
} from 'lucide-react';
import Navbar from '@/components/common/Navbar';
import ScoreCard from '@/components/result/ScoreCard';
import DiscussionView from '@/components/result/DiscussionView';
import PassingScoreSummary from '@/components/result/PassingScoreSummary';
import { ExamResult, STANDARD_MAX_SCORES } from '@/types/exam';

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

export default function AttemptResultPage() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const { status: authStatus } = useSession();

  const [result, setResult] = useState<ExamResult | null>(null);
  const [packageId, setPackageId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDiscussion, setShowDiscussion] = useState(true);

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      void signIn('google', { callbackUrl: `/hasil/${params?.attemptId}` });
      return;
    }
    if (authStatus !== 'authenticated' || !params?.attemptId) return;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/attempts/${params.attemptId}`, { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal memuat hasil ujian.');
        setResult(data.result);
        setPackageId(data.packageId);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat hasil ujian.');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [authStatus, params?.attemptId]);

  if (authStatus === 'loading' || loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navbar currentStep="hasil" />
        <div className="flex flex-1 items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          <span>Memuat laporan nilai dan pembahasan...</span>
        </div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navbar currentStep="hasil" />
        <main className="mx-auto max-w-xl flex-1 px-4 py-10">
          <div className="rounded-2xl border border-red-200 bg-white p-6 dark:border-red-900 dark:bg-slate-900">
            <p className="font-bold text-red-600">Gagal Memuat Hasil</p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{error}</p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const { stats } = result;
  const visualBars = [
    {
      label: 'TWK (Tes Wawasan Kebangsaan)',
      score: result.scoreTWK,
      max: STANDARD_MAX_SCORES.TWK,
      color: 'bg-blue-700 dark:bg-blue-500',
    },
    {
      label: 'TIU (Tes Intelegensi Umum)',
      score: result.scoreTIU,
      max: STANDARD_MAX_SCORES.TIU,
      color: 'bg-blue-600 dark:bg-blue-400',
    },
    {
      label: 'TKP (Tes Karakteristik Pribadi)',
      score: result.scoreTKP,
      max: STANDARD_MAX_SCORES.TKP,
      color: 'bg-blue-500 dark:bg-sky-400',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar currentStep="hasil" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <section className="print-card rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 md:flex-row md:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-700 text-white">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  Hasil Simulasi Tryout CBT CPNS
                </span>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                  Ringkasan Nilai &amp; Pembahasan
                </h1>
              </div>
            </div>

            <div>
              {result.completionType === 'manual' ? (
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

          <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <User className="h-3.5 w-3.5 text-blue-600" />
                Nama Peserta
              </div>
              <p className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">
                {result.participantName}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Layers className="h-3.5 w-3.5 text-blue-600" />
                Paket Ujian
              </div>
              <p className="mt-1 text-sm font-bold text-blue-700 dark:text-blue-400">
                {result.packageName}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-blue-600" />
                Waktu Selesai
              </div>
              <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {formatDateTimeId(result.submittedAt)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Clock className="h-3.5 w-3.5 text-blue-600" />
                Durasi Pengerjaan
              </div>
              <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {formatDurationHuman(result.durationUsedSeconds)}
              </p>
            </div>
          </div>

          <div className="no-print mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowDiscussion((s) => !s)}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <BookOpen className="h-4 w-4" />
              {showDiscussion ? 'Sembunyikan Pembahasan' : 'Lihat Pembahasan'}
            </button>

            {packageId && (
              <button
                type="button"
                onClick={() => router.push(`/ujian/${packageId}`)}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                <RotateCcw className="h-4 w-4" />
                Kerjakan Lagi Paket Ini
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Printer className="h-4 w-4" />
              Cetak Hasil
            </button>

            <Link
              href="/paket-saya"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 sm:ml-auto"
            >
              <Home className="h-4 w-4" />
              Paket &amp; Riwayat Saya
            </Link>
          </div>
        </section>

        <div className="mt-6">
          <PassingScoreSummary
            scoreTWK={result.scoreTWK}
            scoreTIU={result.scoreTIU}
            scoreTKP={result.scoreTKP}
            totalScore={result.totalScore}
            isPassed={result.isPassed}
          />
        </div>
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <ScoreCard
            title="Nilai TWK"
            subtitle="Tes Wawasan Kebangsaan"
            score={result.scoreTWK}
            maxScore={STANDARD_MAX_SCORES.TWK}
            footnote={`${stats.twkCorrect} Benar × 5 Poin`}
          />
          <ScoreCard
            title="Nilai TIU"
            subtitle="Tes Intelegensi Umum"
            score={result.scoreTIU}
            maxScore={STANDARD_MAX_SCORES.TIU}
            footnote={`${stats.tiuCorrect} Benar × 5 Poin`}
          />
          <ScoreCard
            title="Nilai TKP"
            subtitle="Tes Karakteristik Pribadi"
            score={result.scoreTKP}
            maxScore={STANDARD_MAX_SCORES.TKP}
            footnote={`${stats.tkpAnswered} dari ${stats.tkpAnswered + stats.tkpUnanswered} Soal Dijawab`}
          />
          <ScoreCard
            title="Total Nilai SKD"
            subtitle="Akumulasi TWK + TIU + TKP"
            score={result.totalScore}
            maxScore={STANDARD_MAX_SCORES.TOTAL}
            highlight
            footnote={`Total Terjawab: ${stats.totalAnswered}/${stats.totalQuestions} Soal`}
          />
        </section>

        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="print-card rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Visualisasi Capaian Nilai
            </h2>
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
                        className={`h-full rounded-full ${bar.color}`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                <p className="mb-2.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                  Distribusi Bobot TKP
                </p>
                <div className="grid grid-cols-5 gap-2 text-center text-xs">
                  {([5, 4, 3, 2, 1] as const).map((pt) => (
                    <div
                      key={pt}
                      className="rounded-xl border border-slate-200 bg-slate-50 py-2 dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <span className="block text-[11px] font-semibold text-slate-500">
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

          <div className="print-card rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Statistik Pengerjaan
            </h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">Kategori</th>
                    <th className="px-3.5 py-2.5 font-semibold">Dijawab</th>
                    <th className="px-3.5 py-2.5 font-semibold">Kosong</th>
                    <th className="px-3.5 py-2.5 font-semibold">Rincian</th>
                    <th className="px-3.5 py-2.5 text-right font-semibold">Skor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  <tr>
                    <td className="px-3.5 py-3 font-bold">TWK</td>
                    <td className="px-3.5 py-3">{stats.twkAnswered}</td>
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
                    <td className="px-3.5 py-3 text-right font-mono font-bold">
                      {result.scoreTWK} / 150
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-3 font-bold">TIU</td>
                    <td className="px-3.5 py-3">{stats.tiuAnswered}</td>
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
                    <td className="px-3.5 py-3 text-right font-mono font-bold">
                      {result.scoreTIU} / 175
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-3 font-bold">TKP</td>
                    <td className="px-3.5 py-3">{stats.tkpAnswered}</td>
                    <td className="px-3.5 py-3 text-slate-500">{stats.tkpUnanswered}</td>
                    <td className="px-3.5 py-3 text-slate-600 dark:text-slate-300">
                      Bobot Opsi (1–5)
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-bold">
                      {result.scoreTKP} / 225
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {!result.isTkpDistributionFullyStandard && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Terdapat {result.tkpNeedsReviewCount} soal TKP pada paket ini berstatus{' '}
                  <code className="font-mono">perlu_tinjau</code> (skor dihitung sesuai data bank
                  soal).
                </span>
              </div>
            )}
          </div>
        </section>

        {showDiscussion && (
          <DiscussionView
            details={result.details}
            onClose={() => setShowDiscussion(false)}
          />
        )}
      </main>
    </div>
  );
}
