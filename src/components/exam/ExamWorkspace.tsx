'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Clock, PlayCircle, RotateCcw } from 'lucide-react';
import { useExam } from '@/context/ExamContext';
import { OPTION_LETTERS, OptionLetter } from '@/types/exam';
import {
  formatCountdownMMSS,
  getRemainingSeconds,
  getTimerUrgencyLevel,
   TimerUrgency,
} from '@/lib/timerManager';
import ExamHeader from './ExamHeader';
import CategoryTabs from './CategoryTabs';
import QuestionCard from './QuestionCard';
import QuestionNavigation from './QuestionNavigation';
import SubmitConfirmation from './SubmitConfirmation';

export default function ExamWorkspace() {
  const router = useRouter();
  const {
    isInitialized,
    activeSession,
    progress,
    examResult,
    isSubmitting,
    hasRestoredSessionNotice,
    dismissRestoredSessionNotice,
    discardActiveSession,
    selectAnswer,
    unselectAnswer,
    toggleFlag,
    goToQuestion,
    nextQuestion,
    prevQuestion,
    submitActiveExam,
  } = useExam();

  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [urgency, setUrgency] = useState<TimerUrgency>('normal');
  const [restoredRemaining, setRestoredRemaining] = useState<number>(0);

  // Redirect bila tidak ada sesi aktif
  useEffect(() => {
    if (!isInitialized) return;
    if (!activeSession) {
      if (examResult) {
        router.replace('/hasil');
      } else {
        router.replace('/');
      }
    }
  }, [isInitialized, activeSession, examResult, router]);

  // Monitor level urgensi waktu (< 15 menit & < 5 menit) untuk banner peringatan kontekstual
  useEffect(() => {
    if (!activeSession) return;
    const syncUrgency = () => {
      const rem = getRemainingSeconds(activeSession.endTime);
      setUrgency(getTimerUrgencyLevel(rem));
      setRestoredRemaining(rem);
    };
    syncUrgency();
    const id = window.setInterval(syncUrgency, 1000);
    return () => window.clearInterval(id);
  }, [activeSession]);

  const handleAutoSubmit = useCallback(async () => {
    setSubmitModalOpen(false);
    const res = await submitActiveExam('auto_submit');
    if (res) {
      router.replace('/hasil');
    }
  }, [submitActiveExam, router]);

  const handleManualSubmit = useCallback(async () => {
    const res = await submitActiveExam('manual');
    setSubmitModalOpen(false);
    if (res) {
      router.replace('/hasil');
    }
  }, [submitActiveExam, router]);

  const currentQuestion = activeSession
    ? activeSession.questions[activeSession.currentIndex]
    : null;

  // Navigasi cepat dengan keyboard (Panah Kiri/Kanan & huruf A-E)
  useEffect(() => {
    if (!activeSession || !currentQuestion || submitModalOpen || hasRestoredSessionNotice) {
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextQuestion();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevQuestion();
      } else {
        const upper = e.key.toUpperCase() as OptionLetter;
        if (OPTION_LETTERS.includes(upper)) {
          selectAnswer(currentQuestion.id, upper);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeSession,
    currentQuestion,
    submitModalOpen,
    hasRestoredSessionNotice,
    nextQuestion,
    prevQuestion,
    selectAnswer,
  ]);

  if (!isInitialized || !activeSession || !progress || !currentQuestion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Memuat lembar pengerjaan ujian...
      </div>
    );
  }

  const selectedOption = activeSession.answers[currentQuestion.id];
  const isFlagged = Boolean(activeSession.flagged[currentQuestion.id]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 pb-16 dark:bg-slate-950 lg:pb-6">
      <ExamHeader
        participantName={activeSession.participantName}
        packageName={activeSession.packageName}
        endTime={activeSession.endTime}
        onTimeExpired={() => void handleAutoSubmit()}
        onRequestFinish={() => setSubmitModalOpen(true)}
        isSubmitting={isSubmitting}
      />

      {/* Peringatan Waktu < 15 Menit atau < 5 Menit */}
      {urgency === 'critical' && (
        <div
          role="alert"
          className="border-b border-red-300 bg-red-600 px-4 py-2 text-center text-xs font-bold text-white sm:text-sm"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              PERHATIAN! Waktu pengerjaan tersisa kurang dari 5 menit. Ujian akan dikumpulkan
              otomatis saat waktu mencapai 00:00.
            </span>
          </div>
        </div>
      )}

      {urgency === 'warning' && (
        <div
          role="status"
          className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-200"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Pengingat Waktu: Waktu pengerjaan tersisa kurang dari 15 menit. Pastikan seluruh
              jawaban telah terisi.
            </span>
          </div>
        </div>
      )}

      {/* Main Content Layout */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 sm:px-6 sm:py-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left / Main Question Column */}
          <div className="space-y-4 lg:col-span-8 xl:col-span-9">
            <CategoryTabs
              activeCategory={currentQuestion.kategori}
              progress={progress}
              onSelectCategory={(_cat, firstIdx) => goToQuestion(firstIdx)}
            />

            <QuestionCard
              question={currentQuestion}
              totalQuestions={activeSession.questions.length}
              selectedOption={selectedOption}
              isFlagged={isFlagged}
              onSelectOption={(optKey) => selectAnswer(currentQuestion.id, optKey)}
              onClearOption={() => unselectAnswer(currentQuestion.id)}
              onToggleFlag={() => toggleFlag(currentQuestion.id)}
              onPrev={prevQuestion}
              onNext={nextQuestion}
              onRequestFinish={() => setSubmitModalOpen(true)}
              hasPrev={activeSession.currentIndex > 0}
              hasNext={activeSession.currentIndex < activeSession.questions.length - 1}
            />
          </div>

          {/* Right Navigation Column (Desktop Sticky + Mobile Bottom Sheet) */}
          <div className="lg:col-span-4 xl:col-span-3">
            <QuestionNavigation
              questions={activeSession.questions}
              currentIndex={activeSession.currentIndex}
              answers={activeSession.answers}
              flagged={activeSession.flagged}
              progress={progress}
              onSelectQuestion={goToQuestion}
            />
          </div>
        </div>
      </main>

      {/* Modal Konfirmasi Submit Manual */}
      <SubmitConfirmation
        isOpen={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        onConfirmSubmit={() => void handleManualSubmit()}
        progress={progress}
        isSubmitting={isSubmitting}
      />

      {/* Modal Pemulihan Sesi Setelah Refresh / Tutup Halaman */}
      {hasRestoredSessionNotice && restoredRemaining > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resume-session-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <h2
                  id="resume-session-title"
                  className="text-base font-bold text-slate-900 dark:text-white"
                >
                  Sesi Ujian Masih Berlangsung
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Progres pengerjaan sebelumnya berhasil dipulihkan
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Peserta</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {activeSession.participantName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Paket Soal</span>
                <span className="font-bold text-blue-700 dark:text-blue-400">
                  {activeSession.packageName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Progres Jawaban</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {progress.answered} / {progress.total} Soal
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Sisa Waktu</span>
                <span className="font-mono font-extrabold text-blue-700 dark:text-blue-300">
                  {formatCountdownMMSS(restoredRemaining)}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
              <button
                type="button"
                onClick={dismissRestoredSessionNotice}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <PlayCircle className="h-4 w-4" />
                Lanjutkan Ujian
              </button>
              <button
                type="button"
                onClick={() => {
                  discardActiveSession();
                  router.replace('/');
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Batalkan Sesi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
