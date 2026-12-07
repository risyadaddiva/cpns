import {
  BankValidationReport,
  EXPECTED_COMPOSITION,
  OPTION_LETTERS,
  OptionLetter,
  PackageValidationSummary,
  RawBankQuestion,
  STANDARD_MAX_SCORES,
  TkpQuestionValidationIssue,
} from '@/types/exam';
import { groupQuestionsByCategory, groupQuestionsByPackage } from './csvParser';

/**
 * Memeriksa satu soal TKP berdasarkan aturan:
 * 1. Kelima opsi A-E wajib memiliki skor numerik.
 * 2. Setiap opsi mendapatkan skor antara 1 sampai 5.
 * 3. Distribusi ideal adalah tepat permutasi {1, 2, 3, 4, 5} tanpa skor duplikat atau hilang.
 * 4. Tidak pernah mengubah atau mengarang skor pengganti.
 */
export function validateSingleTkpQuestion(
  question: RawBankQuestion
): { isValidDistribution: boolean; maxOptionScore: number; issue?: TkpQuestionValidationIssue } {
  const scoreValues: number[] = [];
  const missingLetters: OptionLetter[] = [];
  const outOfRangeLetters: string[] = [];

  for (const letter of OPTION_LETTERS) {
    const val = question.scores[letter];
    if (val === null || val === undefined || !Number.isFinite(val)) {
      missingLetters.push(letter);
    } else {
      scoreValues.push(val);
      if (!Number.isInteger(val) || val < 1 || val > 5) {
        outOfRangeLetters.push(`${letter}=${val}`);
      }
    }
  }

  const maxOptionScore = scoreValues.length > 0 ? Math.max(...scoreValues) : 0;
  const soalPreview =
    question.soal.length > 85 ? `${question.soal.slice(0, 85)}...` : question.soal;

  if (missingLetters.length > 0) {
    return {
      isValidDistribution: false,
      maxOptionScore,
      issue: {
        paket: question.paket,
        nomor: question.nomor,
        soalPreview,
        scores: { ...question.scores },
        csvStatus: question.statusValidasiTkp,
        issueType: 'missing_score',
        description: `Skor tidak lengkap pada opsi: ${missingLetters.join(', ')}`,
        maxOptionScore,
      },
    };
  }

  if (outOfRangeLetters.length > 0) {
    return {
      isValidDistribution: false,
      maxOptionScore,
      issue: {
        paket: question.paket,
        nomor: question.nomor,
        soalPreview,
        scores: { ...question.scores },
        csvStatus: question.statusValidasiTkp,
        issueType: 'out_of_range',
        description: `Skor di luar rentang 1-5: ${outOfRangeLetters.join(', ')}`,
        maxOptionScore,
      },
    };
  }

  const sorted = [...scoreValues].sort((a, b) => a - b);
  const isCompleteOneToFive =
    sorted.length === 5 &&
    sorted[0] === 1 &&
    sorted[1] === 2 &&
    sorted[2] === 3 &&
    sorted[3] === 4 &&
    sorted[4] === 5;

  if (!isCompleteOneToFive) {
    const counts: Record<number, number> = {};
    for (const s of scoreValues) {
      counts[s] = (counts[s] || 0) + 1;
    }
    const duplicates = Object.entries(counts)
      .filter(([, count]) => count > 1)
      .map(([score, count]) => `skor ${score} muncul ${count}x`);
    const missingScores = [1, 2, 3, 4, 5].filter((expected) => !counts[expected]);

    const parts: string[] = [];
    if (duplicates.length > 0) {
      parts.push(`Duplikat (${duplicates.join(', ')})`);
    }
    if (missingScores.length > 0) {
      parts.push(`Skor belum tersedia: ${missingScores.join(', ')}`);
    }

    return {
      isValidDistribution: false,
      maxOptionScore,
      issue: {
        paket: question.paket,
        nomor: question.nomor,
        soalPreview,
        scores: { ...question.scores },
        csvStatus: question.statusValidasiTkp,
        issueType: 'duplicate_or_incomplete_distribution',
        description: parts.join(' | '),
        maxOptionScore,
      },
    };
  }

  return {
    isValidDistribution: true,
    maxOptionScore,
  };
}

/**
 * Memvalidasi satu paket soal (komposisi 30 TWK, 35 TIU, 45 TKP, kelengkapan teks & 5 opsi,
 * keabsahan kunci TWK/TIU, serta distribusi skor TKP).
 */
export function validatePackageQuestions(
  paketName: string,
  questions: RawBankQuestion[]
): PackageValidationSummary {
  const byCategory = groupQuestionsByCategory(questions);
  const countTWK = byCategory.TWK.length;
  const countTIU = byCategory.TIU.length;
  const countTKP = byCategory.TKP.length;
  const totalQuestions = questions.length;

  const structuralErrors: string[] = [];

  const isCompositionValid =
    totalQuestions === EXPECTED_COMPOSITION.TOTAL &&
    countTWK === EXPECTED_COMPOSITION.TWK &&
    countTIU === EXPECTED_COMPOSITION.TIU &&
    countTKP === EXPECTED_COMPOSITION.TKP;

  if (!isCompositionValid) {
    structuralErrors.push(
      `${paketName}: Komposisi soal tidak sesuai (Total=${totalQuestions}, TWK=${countTWK}, TIU=${countTIU}, TKP=${countTKP}; seharusnya Total=110, TWK=30, TIU=35, TKP=45).`
    );
  }

  let isAllFieldsComplete = true;
  let isTwkTiuKeysValid = true;

  for (const q of questions) {
    if (!q.soal || q.soal.trim() === '') {
      isAllFieldsComplete = false;
      structuralErrors.push(`${paketName} No.${q.nomor}: Teks pertanyaan kosong.`);
    }

    for (const letter of OPTION_LETTERS) {
      if (!q.options[letter] || q.options[letter].trim() === '') {
        isAllFieldsComplete = false;
        structuralErrors.push(`${paketName} No.${q.nomor}: Pilihan opsi_${letter} kosong.`);
      }
    }

    if (q.kategori === 'TWK' || q.kategori === 'TIU') {
      const key = q.kunciJawaban as OptionLetter;
      if (!OPTION_LETTERS.includes(key) || !q.options[key]?.trim()) {
        isTwkTiuKeysValid = false;
        structuralErrors.push(
          `${paketName} No.${q.nomor} (${q.kategori}): Kunci jawaban "${q.kunciJawaban}" tidak sesuai dengan opsi A-E yang tersedia.`
        );
      }
    }
  }

  let tkpValidCount = 0;
  let tkpNeedsReviewCount = 0;
  let actualMaxTkpScore = 0;
  const tkpIssues: TkpQuestionValidationIssue[] = [];

  for (const tkpQ of byCategory.TKP) {
    const check = validateSingleTkpQuestion(tkpQ);
    actualMaxTkpScore += check.maxOptionScore;
    if (check.isValidDistribution) {
      tkpValidCount++;
    } else {
      tkpNeedsReviewCount++;
      if (check.issue) {
        tkpIssues.push(check.issue);
      }
    }
  }

  const isTkpDistributionFullyStandard =
    countTKP === EXPECTED_COMPOSITION.TKP && tkpNeedsReviewCount === 0;

  return {
    paket: paketName,
    totalQuestions,
    countTWK,
    countTIU,
    countTKP,
    isCompositionValid,
    isAllFieldsComplete,
    isTwkTiuKeysValid,
    canStartExam: isCompositionValid && isAllFieldsComplete && isTwkTiuKeysValid,
    tkpValidCount,
    tkpNeedsReviewCount,
    isTkpDistributionFullyStandard,
    actualMaxTkpScore,
    actualMaxTotalScore:
      STANDARD_MAX_SCORES.TWK + STANDARD_MAX_SCORES.TIU + actualMaxTkpScore,
    structuralErrors,
    tkpIssues,
  };
}

/**
 * Memvalidasi keseluruhan bank soal CSV dan menghasilkan laporan lengkap untuk pengembang.
 */
export function validateQuestionBank(questions: RawBankQuestion[]): BankValidationReport {
  const grouped = groupQuestionsByPackage(questions);
  const packageNames = Object.keys(grouped).sort((a, b) =>
    a.localeCompare(b, 'id', { numeric: true })
  );

  const packages: Record<string, PackageValidationSummary> = {};
  const allTkpIssues: TkpQuestionValidationIssue[] = [];
  let totalTkpQuestions = 0;
  let totalTkpValid = 0;
  let totalTkpNeedsReview = 0;
  let isBankStructurallyValid = packageNames.length === 5;

  for (const pkgName of packageNames) {
    const summary = validatePackageQuestions(pkgName, grouped[pkgName]);
    packages[pkgName] = summary;
    totalTkpQuestions += summary.countTKP;
    totalTkpValid += summary.tkpValidCount;
    totalTkpNeedsReview += summary.tkpNeedsReviewCount;
    allTkpIssues.push(...summary.tkpIssues);
    if (!summary.canStartExam) {
      isBankStructurallyValid = false;
    }
  }

  return {
    totalRows: questions.length,
    packageNames,
    totalTkpQuestions,
    totalTkpValid,
    totalTkpNeedsReview,
    isBankStructurallyValid,
    hasTkpDistributionWarnings: totalTkpNeedsReview > 0,
    packages,
    allTkpIssues,
  };
}
