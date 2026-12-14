'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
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
  PlayCircle,
  RotateCcw,
  User,
} from 'lucide-react';
import Navbar from '@/components/common/Navbar';
import ExamHeader from '@/components/exam/ExamHeader';
import CategoryTabs from '@/components/exam/CategoryTabs';
import QuestionCard from '@/components/exam/QuestionCard';
import QuestionNavigation from '@/components/exam/QuestionNavigation';
import SubmitConfirmation from '@/components/exam/SubmitConfirmation';
import {
  CompletionType,
  ExamSession,
  OPTION_LETTERS,
  OptionLetter,
} from '@/types/exam';
import {
  clampQuestionIndex,
  clearQuestionAnswer,
  computeSessionProgress,
  setQuestionAnswer,
  toggleQuestionFlag,
} from '@/lib/answerManager';
import {
  formatCountdownMMSS,
  getRemainingSeconds,
  getTimerUrgencyLevel,
  TimerUrgency,
} from '@/lib/timerManager';
import { StorePackageItem } from '@/components/store/StoreHomePage';

function getSessionStorageKey(email: string, packageId: string): string {
  return `cbt_cpns_db_session_${email.toLowerCase()}_${packageId}`;
}

export default function DbExamPage() {
  const params = useParams<{ packageId: string }>();
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();

  const packageId = params?.packageId || '';
  const userEmail = session?.user?.email || '';

  const [pkgInfo, setPkgInfo] = useState<StorePackageItem | null>(null);
  const [loadingPkg, setLoadingPkg] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);

  const [examSession, setExamSession] = useState<ExamSession | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [starting, setStarting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [restoredNotice, setRestoredNotice] = useState(false);
  const [urgency, setUrgency] = useState<TimerUrgency>('normal');

  const submittedSessionRef = useRef<string | null>(null);
  const examSessionRef = useRef<ExamSession | null>(null);

  useEffect(() => {
    examSessionRef.current = examSession;
  }, [examSession]);

  const storageKey = useMemo(
    () => (userEmail && packageId ? getSessionStorageKey(userEmail, packageId) : ''),
    [userEmail, packageId]
  );

  const persistSession = useCallback(
    (next: ExamSession | null) => {
      if (!storageKey || typeof window === 'undefined') return;
      try {
        if (!next) {
          window.localStorage.removeItem(storageKey);
        } else {
          window.localStorage.setItem(storageKey, JSON.stringify(next));
        }
      } catch {
        // Ignore quota errors
      }
    },
    [storageKey]
  );

  const submitToServer = useCallback(
    async (completionType: CompletionType) => {
      const current = examSessionRef.current;
      if (!current || !packageId) return;
      if (submittedSessionRef.current === current.sessionId) return;

      submittedSessionRef.current = current.sessionId;
      setIsSubmitting(true);

      try {
        const res = await fetch(`/api/exam/${packageId}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session: current,
            completionType,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          submittedSessionRef.current = null;
          throw new Error(data.error || 'Gagal mengumpulkan ujian.');
        }

        persistSession(null);
        setExamSession(null);
        setSubmitModalOpen(false);
        router.replace(`/hasil/${data.attemptId}`);
      } catch (err) {
        submittedSessionRef.current = null;
        alert(err instanceof Error ? err.message : 'Gagal mengumpulkan ujian.');
      } finally {
        setIsSubmitting(false);
      }
    },
    [packageId, persistSession, router]
  );

  // Load package & restore active session from LocalStorage if present
  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      void signIn('google', { callbackUrl: `/ujian/${packageId}` });
      return;
    }
    if (authStatus !== 'authenticated' || !packageId || !userEmail) return;

    let cancelled = false;

    const init = async () => {
      setLoadingPkg(true);
      setAccessError(null);
      try {
        const res = await fetch('/api/packages', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal memuat paket.');

        const found = (data.packages || []).find(
          (p: StorePackageItem) => p.id === packageId
        ) as StorePackageItem | undefined;

        if (cancelled) return;

        if (!found) {
          setAccessError('Paket soal tidak ditemukan.');
          return;
        }
        if (!found.hasAccess) {
          setAccessError(
            'Anda belum memiliki akses aktif untuk paket ini. Silakan checkout terlebih dahulu dan konfirmasi ke WhatsApp Admin.'
          );
          setPkgInfo(found);
          return;
        }

        setPkgInfo(found);

        // Cek apakah ada sesi ujian yang belum selesai di LocalStorage
        if (storageKey) {
          const savedRaw = window.localStorage.getItem(storageKey);
          if (savedRaw) {
            try {
              const saved = JSON.parse(savedRaw) as ExamSession;
              if (saved && saved.status === 'in_progress' && saved.questions?.length > 0) {
                setExamSession(saved);
                examSessionRef.current = saved;
                const rem = getRemainingSeconds(saved.endTime);
                if (rem <= 0) {
                  void submitToServer('auto_submit');
                } else {
                  setRestoredNotice(true);
                }
              }
            } catch {
              window.localStorage.removeItem(storageKey);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setAccessError(err instanceof Error ? err.message : 'Gagal memuat data ujian.');
        }
      } finally {
        if (!cancelled) setLoadingPkg(false);
      }
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, [authStatus, packageId, userEmail, storageKey, submitToServer]);

  // Monitor timer urgency when exam is running
  useEffect(() => {
    if (!examSession) return;
    const sync = () => {
      const rem = getRemainingSeconds(examSession.endTime);
      setUrgency(getTimerUrgencyLevel(rem));
    };
    sync();
    const id = window.setInterval(sync, 1000);
    return () => window.clearInterval(id);
  }, [examSession]);

  const handleStartExam = async () => {
    if (!agreed || starting) return;
    setStarting(true);
    setAccessError(null);
    try {
      const res = await fetch(`/api/exam/${packageId}/start`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memulai ujian.');
      }

      const newSession = data.session as ExamSession;
      submittedSessionRef.current = null;
      persistSession(newSession);
      setExamSession(newSession);
      examSessionRef.current = newSession;
      setRestoredNotice(false);
    } catch (err) {
      setAccessError(err instanceof Error ? err.message : 'Gagal memulai sesi ujian.');
    } finally {
      setStarting(false);
    }
  };

  const updateSessionState = useCallback(
    (updater: (prev: ExamSession) => ExamSession) => {
      setExamSession((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        persistSession(next);
        examSessionRef.current = next;
        return next;
      });
    },
    [persistSession]
  );

  const currentQuestion = examSession
    ? examSession.questions[examSession.currentIndex]
    : null;

  // Keyboard shortcuts
  useEffect(() => {
    if (!examSession || !currentQuestion || submitModalOpen || restoredNotice) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        updateSessionState((prev) => ({
          ...prev,
          currentIndex: clampQuestionIndex(prev, prev.currentIndex + 1),
        }));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        updateSessionState((prev) => ({
          ...prev,
          currentIndex: clampQuestionIndex(prev, prev.currentIndex - 1),
        }));
      } else {
        const upper = e.key.toUpperCase() as OptionLetter;
        if (OPTION_LETTERS.includes(upper)) {
          updateSessionState((prev) => ({
            ...prev,
            answers: setQuestionAnswer(prev.answers, currentQuestion.id, upper),
          }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [examSession, currentQuestion, submitModalOpen, restoredNotice, updateSessionState]);

  const progress = useMemo(() => {
    if (!examSession) return null;
    return computeSessionProgress(
      examSession.questions,
      examSession.answers,
      examSession.flagged
    );
  }, [examSession]);

  if (authStatus === 'loading' || loadingPkg) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navbar />
        <div className="flex flex-1 items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          <span>Menyiapkan ruang ujian CBT...</span>
        </div>
      </div>
    );
  }

  // If access denied or package not found
  if (accessError && !examSession) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navbar />
        <main className="mx-auto max-w-xl flex-1 px-4 py-10">
          <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-soft dark:border-red-900/60 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertCircle className="h-5 w-5" />
              <h1 className="text-lg font-bold">Akses Ujian Belum Tersedia</h1>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{accessError}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                Kembali ke Katalog Paket
              </Link>
              {pkgInfo?.pendingOrder && (
                <Link
                  href={`/checkout/${pkgInfo.pendingOrder.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950"
                >
                  Lihat QRIS &amp; Konfirmasi WA
                </Link>
              )}
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Pre-Exam Confirmation Screen (before starting timer)
  if (!examSession && pkgInfo) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navbar currentStep="konfirmasi" />
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <div className="mb-6 flex items-center gap-3.5 border-b border-slate-200 pb-5 dark:border-slate-800">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-700 text-white">
                <FileCheck2 className="h-6 w-6" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  Konfirmasi Mulai Tryout
                </span>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                  {pkgInfo.name}
                </h1>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <User className="h-4 w-4 text-blue-600" />
                  Peserta (Google Account)
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {session?.user?.name} ({session?.user?.email})
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <Layers className="h-4 w-4 text-blue-600" />
                  Komposisi Soal
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {pkgInfo.counts.total} Soal ({pkgInfo.counts.TWK} TWK &bull; {pkgInfo.counts.TIU}{' '}
                  TIU &bull; {pkgInfo.counts.TKP} TKP)
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <Clock className="h-4 w-4 text-blue-600" />
                  Durasi Pengerjaan
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {pkgInfo.durationMinutes} Menit (Terpadu)
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <CheckSquare className="h-4 w-4 text-blue-600" />
                  Riwayat Pengerjaan
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {pkgInfo.attemptCount > 0
                    ? `Sudah dikerjakan ${pkgInfo.attemptCount}x (Bisa dikerjakan ulang)`
                    : 'Percobaan Pertama'}
                </p>
              </div>
            </div>

            <ul className="mt-5 space-y-1.5 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
              <li>
                &bull; Urutan soal diacak per kategori (TWK, TIU, TKP) beserta pilihan A–E setiap
                memulai sesi baru.
              </li>
              <li>
                &bull; Timer berjalan mundur sejak tombol <strong>Mulai Ujian Sekarang</strong>{' '}
                ditekan dan tetap akurat bila halaman direfresh.
              </li>
              <li>
                &bull; Setelah selesai, nilai otomatis tersimpan ke riwayat akun dan pembahasan
                lengkap langsung terbuka.
              </li>
            </ul>

            <label
              htmlFor="db-exam-ready"
              className={`mt-6 flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                agreed
                  ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40'
              }`}
            >
              <input
                id="db-exam-ready"
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              <span className="text-xs font-medium text-slate-800 dark:text-slate-200 sm:text-sm">
                Saya siap mengikuti ujian simulasi CBT {pkgInfo.name} dan memahami aturan pengerjaan.
              </span>
            </label>

            <div className="mt-6 flex flex-col-reverse items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row">
              <Link
                href="/"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" />
                Kembali
              </Link>

              <button
                type="button"
                disabled={!agreed || starting || pkgInfo.counts.total === 0}
                onClick={() => void handleStartExam()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-7 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:bg-blue-600 dark:hover:bg-blue-500 sm:w-auto"
              >
                {starting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memuat Soal...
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

  if (!examSession || !currentQuestion || !progress) return null;

  const selectedOption = examSession.answers[currentQuestion.id];
  const isFlagged = Boolean(examSession.flagged[currentQuestion.id]);
  const remainingNow = getRemainingSeconds(examSession.endTime);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 pb-16 dark:bg-slate-950 lg:pb-6">
      <ExamHeader
        participantName={examSession.participantName}
        packageName={examSession.packageName}
        endTime={examSession.endTime}
        onTimeExpired={() => void submitToServer('auto_submit')}
        onRequestFinish={() => setSubmitModalOpen(true)}
        isSubmitting={isSubmitting}
      />

      {urgency === 'critical' && (
        <div
          role="alert"
          className="border-b border-red-300 bg-red-600 px-4 py-2 text-center text-xs font-bold text-white sm:text-sm"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              PERHATIAN! Waktu tersisa kurang dari 5 menit. Ujian otomatis dikumpulkan saat 00:00.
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
            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>Pengingat Waktu: Waktu pengerjaan tersisa kurang dari 15 menit.</span>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 sm:px-6 sm:py-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8 xl:col-span-9">
            <CategoryTabs
              activeCategory={currentQuestion.kategori}
              progress={progress}
              onSelectCategory={(_cat, firstIdx) =>
                updateSessionState((prev) => ({
                  ...prev,
                  currentIndex: clampQuestionIndex(prev, firstIdx),
                }))
              }
            />

            <QuestionCard
              question={currentQuestion}
              totalQuestions={examSession.questions.length}
              selectedOption={selectedOption}
              isFlagged={isFlagged}
              onSelectOption={(optKey) =>
                updateSessionState((prev) => ({
                  ...prev,
                  answers: setQuestionAnswer(prev.answers, currentQuestion.id, optKey),
                }))
              }
              onClearOption={() =>
                updateSessionState((prev) => ({
                  ...prev,
                  answers: clearQuestionAnswer(prev.answers, currentQuestion.id),
                }))
              }
              onToggleFlag={() =>
                updateSessionState((prev) => ({
                  ...prev,
                  flagged: toggleQuestionFlag(prev.flagged, currentQuestion.id),
                }))
              }
              onPrev={() =>
                updateSessionState((prev) => ({
                  ...prev,
                  currentIndex: clampQuestionIndex(prev, prev.currentIndex - 1),
                }))
              }
              onNext={() =>
                updateSessionState((prev) => ({
                  ...prev,
                  currentIndex: clampQuestionIndex(prev, prev.currentIndex + 1),
                }))
              }
              onRequestFinish={() => setSubmitModalOpen(true)}
              hasPrev={examSession.currentIndex > 0}
              hasNext={examSession.currentIndex < examSession.questions.length - 1}
            />
          </div>

          <div className="lg:col-span-4 xl:col-span-3">
            <QuestionNavigation
              questions={examSession.questions}
              currentIndex={examSession.currentIndex}
              answers={examSession.answers}
              flagged={examSession.flagged}
              progress={progress}
              onSelectQuestion={(idx) =>
                updateSessionState((prev) => ({
                  ...prev,
                  currentIndex: clampQuestionIndex(prev, idx),
                }))
              }
            />
          </div>
        </div>
      </main>

      <SubmitConfirmation
        isOpen={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        onConfirmSubmit={() => void submitToServer('manual')}
        progress={progress}
        isSubmitting={isSubmitting}
      />

      {restoredNotice && remainingNow > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Sesi Ujian Dipulihkan
                </h2>
                <p className="text-xs text-slate-500">
                  Sisa waktu: <strong className="font-mono">{formatCountdownMMSS(remainingNow)}</strong>{' '}
                  &bull; Terjawab {progress.answered}/{progress.total} soal
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
              <button
                type="button"
                onClick={() => setRestoredNotice(false)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
              >
                <PlayCircle className="h-4 w-4" />
                Lanjutkan Ujian
              </button>
              <button
                type="button"
                onClick={() => {
                  persistSession(null);
                  setExamSession(null);
                  setRestoredNotice(false);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Mulai Ulang Baru
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
