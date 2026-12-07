'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BankValidationReport,
  CompletionType,
  ExamResult,
  ExamSession,
  OptionLetter,
} from '@/types/exam';
import {
  fetchAndParseQuestionBank,
  groupQuestionsByPackage,
} from '@/lib/csvParser';
import { validateQuestionBank } from '@/lib/dataValidation';
import {
  clampQuestionIndex,
  clearQuestionAnswer,
  computeSessionProgress,
  ProgressBreakdown,
  setQuestionAnswer,
  toggleQuestionFlag,
} from '@/lib/answerManager';
import {
  clearActiveSessionFromStorage,
  clearSetupDraft,
  clearTemporaryResult,
  createNewExamSession,
  ExamSetupDraft,
  loadActiveSessionFromStorage,
  loadSetupDraft,
  loadTemporaryResult,
  saveActiveSessionToStorage,
  saveSetupDraft,
  saveTemporaryResult,
} from '@/lib/examSessionManager';
import { evaluateExamSession } from '@/lib/scoringEngine';

interface ExamContextValue {
  isInitialized: boolean;
  isBankLoading: boolean;
  bankError: string | null;
  validationReport: BankValidationReport | null;
  setupDraft: ExamSetupDraft;
  activeSession: ExamSession | null;
  progress: ProgressBreakdown | null;
  examResult: ExamResult | null;
  isSubmitting: boolean;
  hasRestoredSessionNotice: boolean;
  dismissRestoredSessionNotice: () => void;
  updateParticipantName: (name: string) => void;
  updateSelectedPackage: (packageName: string) => void;
  startNewExamSession: (participantName?: string, packageName?: string) => Promise<ExamSession>;
  discardActiveSession: () => void;
  selectAnswer: (questionId: string, optionKey: OptionLetter) => void;
  unselectAnswer: (questionId: string) => void;
  toggleFlag: (questionId: string) => void;
  goToQuestion: (index: number) => void;
  nextQuestion: () => void;
  prevQuestion: () => void;
  submitActiveExam: (completionType: CompletionType) => Promise<ExamResult | null>;
  clearFinishedResultAndGoHome: () => void;
  prepareRepeatTryout: () => void;
  reloadQuestionBank: () => Promise<void>;
}

const ExamContext = createContext<ExamContextValue | undefined>(undefined);

export function ExamProvider({ children }: { children: React.ReactNode }) {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isBankLoading, setIsBankLoading] = useState(true);
  const [bankError, setBankError] = useState<string | null>(null);
  const [validationReport, setValidationReport] = useState<BankValidationReport | null>(null);

  const [setupDraft, setSetupDraft] = useState<ExamSetupDraft>({
    participantName: '',
    selectedPackage: '',
  });
  const [activeSession, setActiveSession] = useState<ExamSession | null>(null);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasRestoredSessionNotice, setHasRestoredSessionNotice] = useState(false);

  // Guard atomik untuk mencegah double submit (manual + timer habis bersamaan)
  const submittedSessionIdRef = useRef<string | null>(null);
  const devWarningLoggedRef = useRef(false);
  const activeSessionRef = useRef<ExamSession | null>(null);

  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  const loadBankAndValidate = useCallback(async () => {
    setIsBankLoading(true);
    setBankError(null);
    try {
      const questions = await fetchAndParseQuestionBank();
      const report = validateQuestionBank(questions);
      setValidationReport(report);

      if (report.hasTkpDistributionWarnings && !devWarningLoggedRef.current) {
        devWarningLoggedRef.current = true;
        console.warn(
          `[CBT Validation Notice] Ditemukan ${report.totalTkpNeedsReview} dari ${report.totalTkpQuestions} soal TKP dengan distribusi skor belum memenuhi standar penuh {1,2,3,4,5} (status perlu_tinjau). Skor asli CSV tetap dipertahankan tanpa modifikasi otomatis.`
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat bank soal CSV.';
      setBankError(msg);
    } finally {
      setIsBankLoading(false);
    }
  }, []);

  // Inisialisasi awal dari LocalStorage & pemuatan validasi CSV
  useEffect(() => {
    const savedDraft = loadSetupDraft();
    setSetupDraft(savedDraft);

    const savedSession = loadActiveSessionFromStorage();
    if (savedSession) {
      setActiveSession(savedSession);
      setHasRestoredSessionNotice(true);
    }

    const tempResult = loadTemporaryResult();
    if (tempResult) {
      setExamResult(tempResult);
    }

    setIsInitialized(true);
    void loadBankAndValidate();
  }, [loadBankAndValidate]);

  const dismissRestoredSessionNotice = useCallback(() => {
    setHasRestoredSessionNotice(false);
  }, []);

  const updateParticipantName = useCallback((name: string) => {
    setSetupDraft((prev) => {
      const next = { ...prev, participantName: name };
      saveSetupDraft(next);
      return next;
    });
  }, []);

  const updateSelectedPackage = useCallback((packageName: string) => {
    setSetupDraft((prev) => {
      const next = { ...prev, selectedPackage: packageName };
      saveSetupDraft(next);
      return next;
    });
  }, []);

  const startNewExamSession = useCallback(
    async (overrideName?: string, overridePackage?: string): Promise<ExamSession> => {
      const finalName = (overrideName ?? setupDraft.participantName).trim();
      const finalPkg = (overridePackage ?? setupDraft.selectedPackage).trim();

      if (!finalName) {
        throw new Error('Nama peserta wajib diisi sebelum memulai ujian.');
      }
      if (!finalPkg) {
        throw new Error('Paket soal wajib dipilih sebelum memulai ujian.');
      }

      const allQuestions = await fetchAndParseQuestionBank();
      const report = validateQuestionBank(allQuestions);
      setValidationReport(report);

      const pkgValidation = report.packages[finalPkg];
      if (!pkgValidation || !pkgValidation.canStartExam) {
        const reason =
          pkgValidation?.structuralErrors.join(' ') ||
          `Paket "${finalPkg}" tidak ditemukan atau tidak valid.`;
        throw new Error(reason);
      }

      const grouped = groupQuestionsByPackage(allQuestions);
      const packageQuestions = grouped[finalPkg];

      // Bersihkan sesi lama & hasil lama sebelum membuat sesi baru
      clearActiveSessionFromStorage();
      clearTemporaryResult();
      setExamResult(null);
      submittedSessionIdRef.current = null;
      setHasRestoredSessionNotice(false);

      const newSession = createNewExamSession(finalName, finalPkg, packageQuestions);
      saveActiveSessionToStorage(newSession);
      setActiveSession(newSession);
      activeSessionRef.current = newSession;

      return newSession;
    },
    [setupDraft.participantName, setupDraft.selectedPackage]
  );

  const discardActiveSession = useCallback(() => {
    clearActiveSessionFromStorage();
    setActiveSession(null);
    activeSessionRef.current = null;
    setHasRestoredSessionNotice(false);
  }, []);

  const persistUpdatedSession = useCallback(
    (updater: (prev: ExamSession) => ExamSession) => {
      setActiveSession((prev) => {
        if (!prev || prev.status !== 'in_progress') return prev;
        const updated = updater(prev);
        saveActiveSessionToStorage(updated);
        activeSessionRef.current = updated;
        return updated;
      });
    },
    []
  );

  const selectAnswer = useCallback(
    (questionId: string, optionKey: OptionLetter) => {
      persistUpdatedSession((prev) => ({
        ...prev,
        answers: setQuestionAnswer(prev.answers, questionId, optionKey),
      }));
    },
    [persistUpdatedSession]
  );

  const unselectAnswer = useCallback(
    (questionId: string) => {
      persistUpdatedSession((prev) => ({
        ...prev,
        answers: clearQuestionAnswer(prev.answers, questionId),
      }));
    },
    [persistUpdatedSession]
  );

  const toggleFlag = useCallback(
    (questionId: string) => {
      persistUpdatedSession((prev) => ({
        ...prev,
        flagged: toggleQuestionFlag(prev.flagged, questionId),
      }));
    },
    [persistUpdatedSession]
  );

  const goToQuestion = useCallback(
    (index: number) => {
      persistUpdatedSession((prev) => ({
        ...prev,
        currentIndex: clampQuestionIndex(prev, index),
      }));
    },
    [persistUpdatedSession]
  );

  const nextQuestion = useCallback(() => {
    persistUpdatedSession((prev) => ({
      ...prev,
      currentIndex: clampQuestionIndex(prev, prev.currentIndex + 1),
    }));
  }, [persistUpdatedSession]);

  const prevQuestion = useCallback(() => {
    persistUpdatedSession((prev) => ({
      ...prev,
      currentIndex: clampQuestionIndex(prev, prev.currentIndex - 1),
    }));
  }, [persistUpdatedSession]);

  const submitActiveExam = useCallback(
    async (completionType: CompletionType): Promise<ExamResult | null> => {
      const current = activeSessionRef.current;
      if (!current || current.status !== 'in_progress') {
        return null;
      }

      // Guard anti double-submit: kunci berdasarkan sessionId
      if (submittedSessionIdRef.current === current.sessionId) {
        return null;
      }
      submittedSessionIdRef.current = current.sessionId;
      setIsSubmitting(true);

      try {
        const bankQuestions = await fetchAndParseQuestionBank();
        const now = Date.now();
        const effectiveSubmittedAt =
          completionType === 'auto_submit' ? Math.min(now, current.endTime) : now;

        const result = evaluateExamSession(
          current,
          bankQuestions,
          completionType,
          Math.max(current.startTime, effectiveSubmittedAt)
        );

        // Hapus data sesi aktif dari LocalStorage segera setelah ujian dikumpulkan
        clearActiveSessionFromStorage();
        setActiveSession(null);
        activeSessionRef.current = null;
        setHasRestoredSessionNotice(false);

        setExamResult(result);
        saveTemporaryResult(result);
        return result;
      } catch (err) {
        // Jika terjadi kegagalan jaringan tak terduga saat memuat CSV, buka kembali lock
        submittedSessionIdRef.current = null;
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const clearFinishedResultAndGoHome = useCallback(() => {
    clearActiveSessionFromStorage();
    clearTemporaryResult();
    clearSetupDraft();
    setActiveSession(null);
    activeSessionRef.current = null;
    setExamResult(null);
    setSetupDraft({ participantName: '', selectedPackage: '' });
    setHasRestoredSessionNotice(false);
  }, []);

  const prepareRepeatTryout = useCallback(() => {
    clearActiveSessionFromStorage();
    clearTemporaryResult();
    setActiveSession(null);
    activeSessionRef.current = null;
    setExamResult(null);
    setHasRestoredSessionNotice(false);
    // Pertahankan nama peserta untuk memudahkan memilih paket ulang, kosongkan paket jika ingin memilih ulang
    setSetupDraft((prev) => {
      const next = { participantName: prev.participantName, selectedPackage: prev.selectedPackage };
      saveSetupDraft(next);
      return next;
    });
  }, []);

  const progress = useMemo(() => {
    if (!activeSession) return null;
    return computeSessionProgress(
      activeSession.questions,
      activeSession.answers,
      activeSession.flagged
    );
  }, [activeSession]);

  const value = useMemo<ExamContextValue>(
    () => ({
      isInitialized,
      isBankLoading,
      bankError,
      validationReport,
      setupDraft,
      activeSession,
      progress,
      examResult,
      isSubmitting,
      hasRestoredSessionNotice,
      dismissRestoredSessionNotice,
      updateParticipantName,
      updateSelectedPackage,
      startNewExamSession,
      discardActiveSession,
      selectAnswer,
      unselectAnswer,
      toggleFlag,
      goToQuestion,
      nextQuestion,
      prevQuestion,
      submitActiveExam,
      clearFinishedResultAndGoHome,
      prepareRepeatTryout,
      reloadQuestionBank: loadBankAndValidate,
    }),
    [
      isInitialized,
      isBankLoading,
      bankError,
      validationReport,
      setupDraft,
      activeSession,
      progress,
      examResult,
      isSubmitting,
      hasRestoredSessionNotice,
      dismissRestoredSessionNotice,
      updateParticipantName,
      updateSelectedPackage,
      startNewExamSession,
      discardActiveSession,
      selectAnswer,
      unselectAnswer,
      toggleFlag,
      goToQuestion,
      nextQuestion,
      prevQuestion,
      submitActiveExam,
      clearFinishedResultAndGoHome,
      prepareRepeatTryout,
      loadBankAndValidate,
    ]
  );

  return <ExamContext.Provider value={value}>{children}</ExamContext.Provider>;
}

export function useExam(): ExamContextValue {
  const ctx = useContext(ExamContext);
  if (!ctx) {
    throw new Error('useExam harus digunakan di dalam ExamProvider');
  }
  return ctx;
}
