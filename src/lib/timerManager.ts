import { EXAM_DURATION_MINUTES, EXAM_DURATION_MS, EXAM_DURATION_SECONDS } from '@/types/exam';

export type TimerUrgency = 'normal' | 'warning' | 'critical' | 'expired';

export const WARNING_THRESHOLD_SECONDS = 15 * 60; // < 15 menit (900 detik)
export const CRITICAL_THRESHOLD_SECONDS = 5 * 60; // < 5 menit (300 detik)

/**
 * Membuat timestamp waktu mulai dan waktu berakhir ujian (default 100 menit).
 */
export function createExamTimestamps(
  nowMs: number = Date.now(),
  durationMinutes: number = EXAM_DURATION_MINUTES
): { startTime: number; endTime: number } {
  const durationMs = durationMinutes * 60 * 1000;
  return {
    startTime: nowMs,
    endTime: nowMs + durationMs,
  };
}

/**
 * Menghitung sisa waktu dalam satuan detik berdasarkan timestamp endTime.
 * Tahan terhadap refresh halaman karena selalu mengacu ke selisih waktu absolut.
 */
export function getRemainingSeconds(
  endTime: number,
  nowMs: number = Date.now(),
  maxCapSeconds: number = EXAM_DURATION_SECONDS
): number {
  const diffMs = endTime - nowMs;
  if (diffMs <= 0) return 0;
  const seconds = Math.ceil(diffMs / 1000);
  return Math.min(seconds, maxCapSeconds);
}

/**
 * Memformat detik menjadi string MM:SS (contoh: 6000 -> "100:00", 899 -> "14:59", 0 -> "00:00").
 */
export function formatCountdownMMSS(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return `${mm}:${ss}`;
}

/**
 * Menentukan level urgensi visual timer:
 * - 'expired' : 00:00 (0 detik)
 * - 'critical': < 5 menit (< 300 detik)
 * - 'warning' : < 15 menit (< 900 detik)
 * - 'normal'  : >= 15 menit
 */
export function getTimerUrgencyLevel(remainingSeconds: number): TimerUrgency {
  if (remainingSeconds <= 0) return 'expired';
  if (remainingSeconds < CRITICAL_THRESHOLD_SECONDS) return 'critical';
  if (remainingSeconds < WARNING_THRESHOLD_SECONDS) return 'warning';
  return 'normal';
}

/**
 * Menghitung durasi pengerjaan yang terpakai dalam detik.
 */
export function calculateDurationUsedSeconds(
  startTime: number,
  submittedAt: number,
  maxDurationMs: number = EXAM_DURATION_MS
): number {
  const elapsedMs = Math.max(0, Math.min(submittedAt - startTime, maxDurationMs));
  return Math.round(elapsedMs / 1000);
}
