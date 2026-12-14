import {
  CompletionType,
  EvaluatedOptionDetail,
  EvaluatedQuestionDetail,
  ExamResult,
  ExamSession,
  ExamStatistics,
  OptionLetter,
  RawBankQuestion,
  STANDARD_MAX_SCORES,
} from '@/types/exam';
import { validateSingleTkpQuestion } from './dataValidation';
import { calculateDurationUsedSeconds } from './timerManager';

/**
 * Mesin penilaian otomatis ujian CPNS (TWK, TIU, TKP).
 * - TWK: Benar = 5, Salah = 0, Kosong = 0 (scoreTWK = benar * 5)
 * - TIU: Benar = 5, Salah = 0, Kosong = 0 (scoreTIU = benar * 5)
 * - TKP: Skor mengikuti bobot opsi asli pada CSV (1-5), Kosong = 0, tanpa sistem benar/salah.
 * - Tidak melakukan pembulatan yang mengubah nilai asli.
 */
export function evaluateExamSession(
  session: ExamSession,
  bankQuestions: RawBankQuestion[],
  completionType: CompletionType,
  submittedAt: number = Date.now()
): ExamResult {
  const bankMap = new Map<string, RawBankQuestion>();
  for (const rawQ of bankQuestions) {
    bankMap.set(rawQ.id, rawQ);
  }

  let twkCorrect = 0;
  let twkWrong = 0;
  let twkAnswered = 0;
  let twkUnanswered = 0;

  let tiuCorrect = 0;
  let tiuWrong = 0;
  let tiuAnswered = 0;
  let tiuUnanswered = 0;

  let tkpAnswered = 0;
  let tkpUnanswered = 0;
  let scoreTKP = 0;
  let actualMaxTKP = 0;
  let tkpNeedsReviewCount = 0;
  const tkpPointCounts: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  const details: EvaluatedQuestionDetail[] = [];

  for (const sessionQ of session.questions) {
    const rawQ = bankMap.get(sessionQ.id);
    if (!rawQ) {
      throw new Error(`Data soal asli "${sessionQ.id}" tidak ditemukan pada bank soal CSV.`);
    }

    const selectedDisplayKey: OptionLetter | null = session.answers[sessionQ.id] ?? null;
    const selectedOptionObj = selectedDisplayKey
      ? sessionQ.options.find((opt) => opt.displayKey === selectedDisplayKey) ?? null
      : null;
    const selectedOriginalKey: OptionLetter | null = selectedOptionObj
      ? selectedOptionObj.originalKey
      : null;

    const isAnswered = selectedDisplayKey !== null && selectedOriginalKey !== null;

    if (sessionQ.kategori === 'TWK' || sessionQ.kategori === 'TIU') {
      const correctOriginalKey = rawQ.kunciJawaban as OptionLetter;
      const correctDisplayObj =
        sessionQ.options.find((opt) => opt.originalKey === correctOriginalKey) ?? null;
      const correctDisplayKey = correctDisplayObj ? correctDisplayObj.displayKey : null;

      const isCorrect = isAnswered && selectedOriginalKey === correctOriginalKey;
      const earnedScore = isCorrect ? 5 : 0;

      if (sessionQ.kategori === 'TWK') {
        if (!isAnswered) {
          twkUnanswered++;
        } else {
          twkAnswered++;
          if (isCorrect) twkCorrect++;
          else twkWrong++;
        }
      } else {
        if (!isAnswered) {
          tiuUnanswered++;
        } else {
          tiuAnswered++;
          if (isCorrect) tiuCorrect++;
          else tiuWrong++;
        }
      }

      const evaluatedOptions: EvaluatedOptionDetail[] = sessionQ.options.map((opt) => ({
        displayKey: opt.displayKey,
        originalKey: opt.originalKey,
        text: opt.text,
        imageUrl: opt.imageUrl,
        score: opt.originalKey === correctOriginalKey ? 5 : 0,
        isCorrectKey: opt.originalKey === correctOriginalKey,
      }));

      details.push({
        id: sessionQ.id,
        examNumber: sessionQ.examNumber,
        originalNumber: sessionQ.originalNumber,
        kategori: sessionQ.kategori,
        soal: sessionQ.soal,
        soalImage: sessionQ.soalImage,
        options: evaluatedOptions,
        selectedDisplayKey,
        selectedOriginalKey,
        correctDisplayKey,
        correctOriginalKey,
        earnedScore,
        maxPossibleScore: 5,
        isAnswered,
        isCorrect,
        penjelasan: rawQ.penjelasan,
      });
    } else {
      // Penilaian TKP: menggunakan skor setiap opsi sesuai data CSV tanpa benar/salah
      const tkpValidation = validateSingleTkpQuestion(rawQ);
      actualMaxTKP += tkpValidation.maxOptionScore;
      if (!tkpValidation.isValidDistribution) {
        tkpNeedsReviewCount++;
      }

      const earnedScore =
        isAnswered && selectedOriginalKey ? (rawQ.scores[selectedOriginalKey] ?? 0) : 0;

      if (!isAnswered) {
        tkpUnanswered++;
      } else {
        tkpAnswered++;
        scoreTKP += earnedScore;
        if (
          earnedScore === 1 ||
          earnedScore === 2 ||
          earnedScore === 3 ||
          earnedScore === 4 ||
          earnedScore === 5
        ) {
          tkpPointCounts[earnedScore] += 1;
        }
      }

      const evaluatedOptions: EvaluatedOptionDetail[] = sessionQ.options.map((opt) => ({
        displayKey: opt.displayKey,
        originalKey: opt.originalKey,
        text: opt.text,
        imageUrl: opt.imageUrl,
        score: rawQ.scores[opt.originalKey] ?? 0,
        isCorrectKey: false,
      }));

      details.push({
        id: sessionQ.id,
        examNumber: sessionQ.examNumber,
        originalNumber: sessionQ.originalNumber,
        kategori: 'TKP',
        soal: sessionQ.soal,
        soalImage: sessionQ.soalImage,
        options: evaluatedOptions,
        selectedDisplayKey,
        selectedOriginalKey,
        correctDisplayKey: null,
        correctOriginalKey: null,
        earnedScore,
        maxPossibleScore: tkpValidation.maxOptionScore,
        isAnswered,
        isCorrect: null,
        penjelasan: rawQ.penjelasan,
        tkpValidationNote: tkpValidation.issue?.description,
      });
    }
  }

  const scoreTWK = twkCorrect * 5;
  const scoreTIU = tiuCorrect * 5;
  const totalScore = scoreTWK + scoreTIU + scoreTKP;

  const totalAnswered = twkAnswered + tiuAnswered + tkpAnswered;
  const totalUnanswered = twkUnanswered + tiuUnanswered + tkpUnanswered;

  const stats: ExamStatistics = {
    totalQuestions: session.questions.length,
    totalAnswered,
    totalUnanswered,
    twkAnswered,
    twkUnanswered,
    twkCorrect,
    twkWrong,
    tiuAnswered,
    tiuUnanswered,
    tiuCorrect,
    tiuWrong,
    tkpAnswered,
    tkpUnanswered,
    tkpPointCounts,
  };

  return {
    sessionId: session.sessionId,
    participantName: session.participantName,
    packageName: session.packageName,
    startTime: session.startTime,
    submittedAt,
    durationUsedSeconds: calculateDurationUsedSeconds(
      session.startTime,
      submittedAt,
      session.endTime > session.startTime ? session.endTime - session.startTime : undefined
    ),
    completionType,
    scoreTWK,
    scoreTIU,
    scoreTKP,
    totalScore,
    actualMaxTKP,
    actualMaxTotal: STANDARD_MAX_SCORES.TWK + STANDARD_MAX_SCORES.TIU + actualMaxTKP,
    isTkpDistributionFullyStandard: tkpNeedsReviewCount === 0,
    tkpNeedsReviewCount,
    stats,
    details,
  };
}
