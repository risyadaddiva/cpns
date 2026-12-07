import {
  ExamSession,
  OptionLetter,
  QuestionCategory,
  SessionQuestion,
} from '@/types/exam';

export interface ProgressBreakdown {
  total: number;
  answered: number;
  unanswered: number;
  flagged: number;
  percentage: number;
  byCategory: Record<
    QuestionCategory,
    {
      total: number;
      answered: number;
      firstIndex: number;
    }
  >;
}

/**
 * Menyimpan atau memperbarui pilihan jawaban peserta untuk sebuah soal.
 */
export function setQuestionAnswer(
  answers: Record<string, OptionLetter>,
  questionId: string,
  selectedDisplayKey: OptionLetter
): Record<string, OptionLetter> {
  return {
    ...answers,
    [questionId]: selectedDisplayKey,
  };
}

/**
 * Menghapus jawaban pada suatu soal jika peserta ingin mengosongkan kembali pilihannya.
 */
export function clearQuestionAnswer(
  answers: Record<string, OptionLetter>,
  questionId: string
): Record<string, OptionLetter> {
  const next = { ...answers };
  delete next[questionId];
  return next;
}

/**
 * Mengubah status penandaan "Ragu-ragu / Tandai untuk ditinjau" pada suatu soal.
 */
export function toggleQuestionFlag(
  flagged: Record<string, boolean>,
  questionId: string
): Record<string, boolean> {
  const next = { ...flagged };
  if (next[questionId]) {
    delete next[questionId];
  } else {
    next[questionId] = true;
  }
  return next;
}

/**
 * Menghitung ringkasan progres pengerjaan ujian secara real-time.
 */
export function computeSessionProgress(
  questions: SessionQuestion[],
  answers: Record<string, OptionLetter>,
  flagged: Record<string, boolean>
): ProgressBreakdown {
  const total = questions.length;
  let answered = 0;
  let flaggedCount = 0;

  const byCategory: ProgressBreakdown['byCategory'] = {
    TWK: { total: 0, answered: 0, firstIndex: -1 },
    TIU: { total: 0, answered: 0, firstIndex: -1 },
    TKP: { total: 0, answered: 0, firstIndex: -1 },
  };

  questions.forEach((q, idx) => {
    const catInfo = byCategory[q.kategori];
    if (catInfo) {
      catInfo.total += 1;
      if (catInfo.firstIndex === -1) {
        catInfo.firstIndex = idx;
      }
      if (answers[q.id]) {
        catInfo.answered += 1;
      }
    }

    if (answers[q.id]) {
      answered += 1;
    }
    if (flagged[q.id]) {
      flaggedCount += 1;
    }
  });

  const unanswered = Math.max(0, total - answered);
  const percentage = total > 0 ? Math.round((answered / total) * 100) : 0;

  return {
    total,
    answered,
    unanswered,
    flagged: flaggedCount,
    percentage,
    byCategory,
  };
}

/**
 * Memperbarui indeks soal aktif dalam rentang yang valid [0 .. questions.length - 1].
 */
export function clampQuestionIndex(session: ExamSession, targetIndex: number): number {
  if (session.questions.length === 0) return 0;
  return Math.max(0, Math.min(targetIndex, session.questions.length - 1));
}
