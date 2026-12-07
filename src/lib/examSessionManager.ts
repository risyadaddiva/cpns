import {
  EXAM_DURATION_MINUTES,
  ExamResult,
  ExamSession,
  RawBankQuestion,
} from '@/types/exam';
import { buildRandomizedSessionQuestions, RandomizerConfig } from './questionRandomizer';
import { createExamTimestamps } from './timerManager';

export const ACTIVE_SESSION_STORAGE_KEY = 'cbt_cpns_active_session_v1';
export const SETUP_DRAFT_STORAGE_KEY = 'cbt_cpns_setup_draft_v1';
export const TEMP_RESULT_SESSION_KEY = 'cbt_cpns_temp_result_v1';

export interface ExamSetupDraft {
  participantName: string;
  selectedPackage: string;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

/**
 * Membuat objek ExamSession baru yang siap disimpan ke LocalStorage.
 * Tidak ada kunci jawaban, bobot skor TKP, atau penjelasan soal yang ikut disimpan!
 */
export function createNewExamSession(
  participantName: string,
  packageName: string,
  packageQuestions: RawBankQuestion[],
  nowMs: number = Date.now(),
  durationMinutes: number = EXAM_DURATION_MINUTES,
  randomizerConfig?: RandomizerConfig
): ExamSession {
  const sessionQuestions = buildRandomizedSessionQuestions(packageQuestions, randomizerConfig);
  const { startTime, endTime } = createExamTimestamps(nowMs, durationMinutes);

  return {
    sessionId: `cbt-${nowMs}-${Math.random().toString(36).slice(2, 8)}`,
    participantName: participantName.trim(),
    packageName,
    questions: sessionQuestions,
    answers: {},
    flagged: {},
    currentIndex: 0,
    startTime,
    endTime,
    status: 'in_progress',
  };
}

/**
 * Menyimpan sesi ujian aktif ke LocalStorage secara otomatis.
 */
export function saveActiveSessionToStorage(session: ExamSession): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch (err) {
    console.error('Gagal menyimpan progres ujian ke LocalStorage:', err);
  }
}

/**
 * Memuat sesi ujian yang masih aktif dari LocalStorage.
 */
export function loadActiveSessionFromStorage(): ExamSession | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ExamSession;
    if (
      !parsed ||
      typeof parsed.sessionId !== 'string' ||
      !Array.isArray(parsed.questions) ||
      parsed.questions.length === 0 ||
      parsed.status !== 'in_progress'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Menghapus data sesi ujian aktif dari LocalStorage (dipanggil segera setelah submit
 * atau ketika peserta memulai sesi baru).
 */
export function clearActiveSessionFromStorage(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

/**
 * Menyimpan draft pendaftaran sebelum ujian dimulai (nama peserta & paket terpilih).
 */
export function saveSetupDraft(draft: ExamSetupDraft): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(SETUP_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage errors
  }
}

export function loadSetupDraft(): ExamSetupDraft {
  if (!isBrowser()) {
    return { participantName: '', selectedPackage: '' };
  }
  try {
    const raw = window.localStorage.getItem(SETUP_DRAFT_STORAGE_KEY);
    if (!raw) return { participantName: '', selectedPackage: '' };
    const parsed = JSON.parse(raw) as Partial<ExamSetupDraft>;
    return {
      participantName: typeof parsed.participantName === 'string' ? parsed.participantName : '',
      selectedPackage: typeof parsed.selectedPackage === 'string' ? parsed.selectedPackage : '',
    };
  } catch {
    return { participantName: '', selectedPackage: '' };
  }
}

export function clearSetupDraft(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(SETUP_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Menyimpan hasil sementara di sessionStorage hanya selama peserta sedang membuka halaman Hasil/Pembahasan,
 * dan langsung dihapus setelah peserta keluar ke Beranda atau memulai sesi baru.
 */
export function saveTemporaryResult(result: ExamResult): void {
  if (!isBrowser()) return;
  try {
    window.sessionStorage.setItem(TEMP_RESULT_SESSION_KEY, JSON.stringify(result));
  } catch {
    // Ignore
  }
}

export function loadTemporaryResult(): ExamResult | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.sessionStorage.getItem(TEMP_RESULT_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ExamResult;
  } catch {
    return null;
  }
}

export function clearTemporaryResult(): void {
  if (!isBrowser()) return;
  try {
    window.sessionStorage.removeItem(TEMP_RESULT_SESSION_KEY);
  } catch {
    // Ignore
  }
}
