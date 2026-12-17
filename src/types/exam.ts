export type OptionLetter = 'A' | 'B' | 'C' | 'D' | 'E';

export type QuestionCategory = 'TWK' | 'TIU' | 'TKP';

export const OPTION_LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D', 'E'];

export const EXAM_DURATION_MINUTES = 100;
export const EXAM_DURATION_SECONDS = EXAM_DURATION_MINUTES * 60; // 6000 seconds
export const EXAM_DURATION_MS = EXAM_DURATION_SECONDS * 1000;

export const EXPECTED_COMPOSITION = {
  TWK: 30,
  TIU: 35,
  TKP: 45,
  TOTAL: 110,
} as const;

export const STANDARD_MAX_SCORES = {
  TWK: 150,
  TIU: 175,
  TKP: 225,
  TOTAL: 550,
} as const;

export const MINIMUM_PASS_SCORES = {
  TWK: 65,
  TIU: 80,
  TKP: 166,
} as const;

/**
 * Representasi mentah satu baris soal dari Bank_Soal_CPNS_Normalisasi.csv.
 * Hanya disimpan di memori bank soal & engine penilaian (TIDAK disimpan ke LocalStorage sesi ujian).
 */
export interface RawBankQuestion {
  id: string; // "${paket}-${nomor}"
  paket: string;
  nomor: number;
  kategori: QuestionCategory;
  soal: string;
  soalImage?: string;
  options: Record<OptionLetter, string>;
  optionImages?: Partial<Record<OptionLetter, string>>;
  kunciJawaban: OptionLetter | string;
  scores: Record<OptionLetter, number | null>;
  penjelasan: string;
  statusValidasiTkp: string;
}

/**
 * Opsi jawaban yang sudah diacak dan aman ditampilkan saat ujian berlangsung
 * tanpa menyertakan kunci jawaban maupun bobot skor.
 */
export interface ExamOptionDisplay {
  displayKey: OptionLetter; // Label A-E yang tampil ke peserta
  originalKey: OptionLetter; // Label A-E asli pada CSV/Excel untuk pencocokan skor akhir
  text: string;
  imageUrl?: string;
}

/**
 * Soal pada sesi ujian aktif (bebas dari kunci jawaban, skor opsi, dan penjelasan).
 */
export interface SessionQuestion {
  id: string;
  examNumber: number; // Nomor urut 1..110 setelah pengacakan per kategori
  originalNumber: number; // Nomor asli pada CSV/Excel
  paket: string;
  kategori: QuestionCategory;
  soal: string;
  soalImage?: string;
  options: ExamOptionDisplay[];
}

export type SessionStatus = 'in_progress' | 'submitted';

export type CompletionType = 'manual' | 'auto_submit';

/**
 * State sesi ujian yang disimpan di LocalStorage selama pengerjaan.
 */
export interface ExamSession {
  sessionId: string;
  participantName: string;
  packageName: string;
  questions: SessionQuestion[];
  answers: Record<string, OptionLetter>; // question.id -> displayKey ('A'..'E')
  flagged: Record<string, boolean>; // question.id -> ditandai ragu-ragu
  currentIndex: number; // 0..109
  startTime: number; // Timestamp ms
  endTime: number; // Timestamp ms
  status: SessionStatus;
}

export type TkpIssueType =
  | 'missing_score'
  | 'out_of_range'
  | 'duplicate_or_incomplete_distribution';

export interface TkpQuestionValidationIssue {
  paket: string;
  nomor: number;
  soalPreview: string;
  scores: Record<OptionLetter, number | null>;
  csvStatus: string;
  issueType: TkpIssueType;
  description: string;
  maxOptionScore: number;
}

export interface PackageValidationSummary {
  paket: string;
  totalQuestions: number;
  countTWK: number;
  countTIU: number;
  countTKP: number;
  isCompositionValid: boolean;
  isAllFieldsComplete: boolean;
  isTwkTiuKeysValid: boolean;
  canStartExam: boolean;
  tkpValidCount: number;
  tkpNeedsReviewCount: number;
  isTkpDistributionFullyStandard: boolean;
  actualMaxTkpScore: number;
  actualMaxTotalScore: number;
  structuralErrors: string[];
  tkpIssues: TkpQuestionValidationIssue[];
}

export interface BankValidationReport {
  totalRows: number;
  packageNames: string[];
  totalTkpQuestions: number;
  totalTkpValid: number;
  totalTkpNeedsReview: number;
  isBankStructurallyValid: boolean;
  hasTkpDistributionWarnings: boolean;
  packages: Record<string, PackageValidationSummary>;
  allTkpIssues: TkpQuestionValidationIssue[];
}

export interface EvaluatedOptionDetail {
  displayKey: OptionLetter;
  originalKey: OptionLetter;
  text: string;
  imageUrl?: string;
  score: number;
  isCorrectKey: boolean; // Berlaku untuk TWK & TIU
}

export interface EvaluatedQuestionDetail {
  id: string;
  examNumber: number;
  originalNumber: number;
  kategori: QuestionCategory;
  soal: string;
  soalImage?: string;
  options: EvaluatedOptionDetail[];
  selectedDisplayKey: OptionLetter | null;
  selectedOriginalKey: OptionLetter | null;
  correctDisplayKey: OptionLetter | null; // Untuk TWK & TIU
  correctOriginalKey: OptionLetter | null; // Untuk TWK & TIU
  earnedScore: number;
  maxPossibleScore: number;
  isAnswered: boolean;
  isCorrect: boolean | null; // null untuk TKP karena TKP tidak memakai sistem benar/salah
  penjelasan: string;
  tkpValidationNote?: string;
}

export interface ExamStatistics {
  totalQuestions: number;
  totalAnswered: number;
  totalUnanswered: number;
  twkAnswered: number;
  twkUnanswered: number;
  twkCorrect: number;
  twkWrong: number;
  tiuAnswered: number;
  tiuUnanswered: number;
  tiuCorrect: number;
  tiuWrong: number;
  tkpAnswered: number;
  tkpUnanswered: number;
  tkpPointCounts: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface ExamResult {
  sessionId: string;
  participantName: string;
  packageName: string;
  startTime: number;
  submittedAt: number;
  durationUsedSeconds: number;
  completionType: CompletionType;
  scoreTWK: number;
  scoreTIU: number;
  scoreTKP: number;
  totalScore: number;
  isPassed?: boolean;
  passThresholds?: typeof MINIMUM_PASS_SCORES;
  actualMaxTKP: number;
  actualMaxTotal: number;
  isTkpDistributionFullyStandard: boolean;
  tkpNeedsReviewCount: number;
  stats: ExamStatistics;
  details: EvaluatedQuestionDetail[];
}
