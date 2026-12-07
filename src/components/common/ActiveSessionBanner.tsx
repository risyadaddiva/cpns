'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, PlayCircle, RotateCcw } from 'lucide-react';
import { useExam } from '@/context/ExamContext';
import { formatCountdownMMSS, getRemainingSeconds } from '@/lib/timerManager';

export default function ActiveSessionBanner() {
  const router = useRouter();
  const { activeSession, progress, discardActiveSession, submitActiveExam } = useExam();
  const [remainingSec, setRemainingSec] = useState<number>(0);

  useEffect(() => {
    if (!activeSession) return;
    const update = () => {
      setRemainingSec(getRemainingSeconds(activeSession.endTime));
    };
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [activeSession]);

  if (!activeSession) return null;

  const isExpired = remainingSec <= 0;

  const handleResume = async () => {
    if (isExpired) {
      await submitActiveExam('auto_submit');
      router.push('/hasil');
    } else {
      router.push('/ujian');
    }
  };

  return (
    <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50/90 p-4 shadow-sm dark:border-blue-800/70 dark:bg-blue-950/40 sm:p-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-700 px-2.5 py-0.5 text-xs font-semibold text-white dark:bg-blue-600">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
              Sesi Ujian Masih Berlangsung
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 dark:text-blue-200">
              <Clock className="h-3.5 w-3.5" />
              Sisa Waktu: {formatCountdownMMSS(remainingSec)}
            </span>
          </div>
          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
            Peserta: <span className="font-bold">{activeSession.participantName}</span> &bull;{' '}
            <span className="font-bold">{activeSession.packageName}</span> &bull; Terjawab{' '}
            <span className="font-bold">
              {progress?.answered ?? 0}/{activeSession.questions.length}
            </span>{' '}
            soal
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {isExpired
              ? 'Waktu pengerjaan sesi sebelumnya telah berakhir. Klik tombol di samping untuk melihat hasil perhitungan nilai otomatis.'
              : 'Progres jawaban dan sisa waktu Anda tersimpan otomatis. Anda dapat melanjutkan ujian tanpa kehilangan jawaban sebelumnya.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleResume}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500/50 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <PlayCircle className="h-4 w-4" />
            {isExpired ? 'Lihat Hasil Auto Submit' : 'Lanjutkan Ujian'}
          </button>
          <button
            type="button"
            onClick={discardActiveSession}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Akhiri & Mulai Baru
          </button>
        </div>
      </div>
    </div>
  );
}
