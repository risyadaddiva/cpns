import {
  ExamOptionDisplay,
  OPTION_LETTERS,
  OptionLetter,
  RawBankQuestion,
  SessionQuestion,
} from '@/types/exam';
import { groupQuestionsByCategory } from './csvParser';

/**
 * Algoritma pengacakan Fisher-Yates yang tidak mengubah array asli.
 */
export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Mengacak pilihan jawaban A-E untuk satu soal dengan tetap mempertahankan
 * referensi originalKey ('A'..'E') agar kunci jawaban dan skor TKP tetap mengikuti opsi aslinya.
 */
export function randomizeQuestionOptions(
  rawQuestion: RawBankQuestion,
  shouldShuffleOptions = true,
  rng: () => number = Math.random
): ExamOptionDisplay[] {
  const sourceOrder: OptionLetter[] = shouldShuffleOptions
    ? shuffleArray(OPTION_LETTERS, rng)
    : [...OPTION_LETTERS];

  return sourceOrder.map((originalKey, index) => ({
    displayKey: OPTION_LETTERS[index],
    originalKey,
    text: rawQuestion.options[originalKey],
  }));
}

export interface RandomizerConfig {
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  rng?: () => number;
}

/**
 * Menyusun 110 soal sesi ujian dengan ketentuan:
 * - Pengacakan urutan soal dilakukan secara TERPISAH untuk TWK (1-30), TIU (31-65), dan TKP (66-110).
 * - Opsi A-E diacak namun tetap memetakan originalKey ke opsi aslinya.
 * - Menghapus seluruh kunci jawaban, bobot skor, dan penjelasan dari objek sesi ujian.
 */
export function buildRandomizedSessionQuestions(
  packageQuestions: RawBankQuestion[],
  config: RandomizerConfig = {}
): SessionQuestion[] {
  const {
    shuffleQuestions = true,
    shuffleOptions = true,
    rng = Math.random,
  } = config;

  const grouped = groupQuestionsByCategory(packageQuestions);

  const orderedTWK = shuffleQuestions ? shuffleArray(grouped.TWK, rng) : [...grouped.TWK];
  const orderedTIU = shuffleQuestions ? shuffleArray(grouped.TIU, rng) : [...grouped.TIU];
  const orderedTKP = shuffleQuestions ? shuffleArray(grouped.TKP, rng) : [...grouped.TKP];

  const combined = [...orderedTWK, ...orderedTIU, ...orderedTKP];

  return combined.map((rawQ, idx) => ({
    id: rawQ.id,
    examNumber: idx + 1,
    originalNumber: rawQ.nomor,
    paket: rawQ.paket,
    kategori: rawQ.kategori,
    soal: rawQ.soal,
    options: randomizeQuestionOptions(rawQ, shuffleOptions, rng),
  }));
}
