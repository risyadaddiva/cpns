import * as XLSX from 'xlsx';
import {
  OPTION_LETTERS,
  OptionLetter,
  QuestionCategory,
  RawBankQuestion,
} from '@/types/exam';
import { validateSingleTkpQuestion } from './dataValidation';

export interface DbQuestionLike {
  _id: unknown;
  packageId: unknown;
  nomor: number;
  kategori: QuestionCategory;
  soal: string;
  soal_image?: string;
  opsi_A: string;
  opsi_B: string;
  opsi_C: string;
  opsi_D: string;
  opsi_E: string;
  gambar_A?: string;
  gambar_B?: string;
  gambar_C?: string;
  gambar_D?: string;
  gambar_E?: string;
  kunci_jawaban?: string;
  skor_A: number;
  skor_B: number;
  skor_C: number;
  skor_D: number;
  skor_E: number;
  penjelasan?: string;
  status_validasi_tkp?: string;
}

/**
 * Mengonversi dokumen Question dari MongoDB ke struktur RawBankQuestion
 * agar kompatibel langsung dengan questionRandomizer & scoringEngine.
 */
export function mapDbQuestionToRaw(
  doc: DbQuestionLike,
  packageName: string
): RawBankQuestion {
  return {
    id: String(doc._id),
    paket: packageName,
    nomor: doc.nomor,
    kategori: doc.kategori,
    soal: doc.soal || '',
    soalImage: doc.soal_image || undefined,
    options: {
      A: doc.opsi_A || '',
      B: doc.opsi_B || '',
      C: doc.opsi_C || '',
      D: doc.opsi_D || '',
      E: doc.opsi_E || '',
    },
    optionImages: {
      A: doc.gambar_A || undefined,
      B: doc.gambar_B || undefined,
      C: doc.gambar_C || undefined,
      D: doc.gambar_D || undefined,
      E: doc.gambar_E || undefined,
    },
    kunciJawaban: (doc.kunci_jawaban || '').toUpperCase(),
    scores: {
      A: Number(doc.skor_A ?? 0),
      B: Number(doc.skor_B ?? 0),
      C: Number(doc.skor_C ?? 0),
      D: Number(doc.skor_D ?? 0),
      E: Number(doc.skor_E ?? 0),
    },
    penjelasan: doc.penjelasan || '',
    statusValidasiTkp: doc.status_validasi_tkp || 'tidak_berlaku',
  };
}

export interface ParsedImportRow {
  paket: string;
  nomor: number;
  kategori: QuestionCategory;
  soal: string;
  soal_image: string;
  opsi_A: string;
  opsi_B: string;
  opsi_C: string;
  opsi_D: string;
  opsi_E: string;
  gambar_A: string;
  gambar_B: string;
  gambar_C: string;
  gambar_D: string;
  gambar_E: string;
  kunci_jawaban: string;
  skor_A: number;
  skor_B: number;
  skor_C: number;
  skor_D: number;
  skor_E: number;
  penjelasan: string;
  status_validasi_tkp: string;
}

function normalizeHeaderKey(key: string): string {
  return key.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, '_');
}

function getField(row: Record<string, unknown>, ...candidates: string[]): string {
  for (const key of Object.keys(row)) {
    const norm = normalizeHeaderKey(key);
    if (candidates.includes(norm)) {
      const val = row[key];
      return val === null || val === undefined ? '' : String(val).trim();
    }
  }
  return '';
}

function parseNum(val: string, fallback: number): number {
  if (!val) return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function deriveHighestScoreLetter(scores: Record<OptionLetter, number>): OptionLetter {
  let bestLetter: OptionLetter = 'A';
  let bestScore = scores.A;
  for (const l of OPTION_LETTERS) {
    if (scores[l] > bestScore) {
      bestScore = scores[l];
      bestLetter = l;
    }
  }
  return bestLetter;
}

/**
 * Mem-parse buffer file Excel (.xlsx / .xls) atau .csv dengan format baru sesuai Paket_Soal_1.xlsx:
 * Kolom standar: no, kategori, Soal, Pilihan_A..Pilihan_E, POIN A..POIN E, penjelasan
 * (serta mendukung kolom opsional paket, kunci_jawaban, gambar_soal, gambar_A..gambar_E).
 */
export function parseSpreadsheetBuffer(
  buffer: Buffer,
  defaultPackageName = 'Paket 1'
): { rows: ParsedImportRow[]; errors: string[] } {
  const workbook = XLSX.read(buffer, { type: 'buffer', codepage: 65001 });
  const firstSheetName = workbook.SheetNames.includes('Soal')
    ? 'Soal'
    : workbook.SheetNames[0];

  if (!firstSheetName) {
    return { rows: [], errors: ['File Excel/CSV tidak memiliki sheet data.'] };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  if (rawObjects.length === 0) {
    return { rows: [], errors: ['File Excel/CSV tidak berisi baris soal.'] };
  }

  const rows: ParsedImportRow[] = [];
  const errors: string[] = [];

  rawObjects.forEach((rawRow, idx) => {
    const lineNum = idx + 2;
    const paket = getField(rawRow, 'paket') || defaultPackageName;
    const nomorStr = getField(rawRow, 'no', 'nomor');
    const kategoriRaw = getField(rawRow, 'kategori').toUpperCase();
    const soal = getField(rawRow, 'soal');
    const soal_image = getField(rawRow, 'gambar_soal', 'soal_image', 'image_soal');

    const opsi_A = getField(rawRow, 'pilihan_a', 'opsi_a');
    const opsi_B = getField(rawRow, 'pilihan_b', 'opsi_b');
    const opsi_C = getField(rawRow, 'pilihan_c', 'opsi_c');
    const opsi_D = getField(rawRow, 'pilihan_d', 'opsi_d');
    const opsi_E = getField(rawRow, 'pilihan_e', 'opsi_e');

    const gambar_A = getField(rawRow, 'gambar_a', 'image_a');
    const gambar_B = getField(rawRow, 'gambar_b', 'image_b');
    const gambar_C = getField(rawRow, 'gambar_c', 'image_c');
    const gambar_D = getField(rawRow, 'gambar_d', 'image_d');
    const gambar_E = getField(rawRow, 'gambar_e', 'image_e');

    const kunciExplicit = getField(rawRow, 'kunci_jawaban').toUpperCase();
    const penjelasan = getField(rawRow, 'penjelasan');
    const statusCsv = getField(rawRow, 'status_validasi_tkp');

    // Lewati baris kosong sepenuhnya
    if (!soal && !soal_image && !opsi_A && !gambar_A && !kategoriRaw) {
      return;
    }

    if (kategoriRaw !== 'TWK' && kategoriRaw !== 'TIU' && kategoriRaw !== 'TKP') {
      errors.push(`Baris ${lineNum}: Kategori "${kategoriRaw}" harus bernilai TWK, TIU, atau TKP.`);
      return;
    }

    const hasQuestionContent = Boolean(soal || soal_image);
    const hasAllOptions =
      Boolean(opsi_A || gambar_A) &&
      Boolean(opsi_B || gambar_B) &&
      Boolean(opsi_C || gambar_C) &&
      Boolean(opsi_D || gambar_D) &&
      Boolean(opsi_E || gambar_E);

    if (!hasQuestionContent || !hasAllOptions) {
      errors.push(
        `Baris ${lineNum}: Pertanyaan dan kelima pilihan (Pilihan_A s.d. Pilihan_E atau gambarnya) wajib diisi.`
      );
      return;
    }

    const kategori = kategoriRaw as QuestionCategory;
    const nomor = parseNum(nomorStr, idx + 1);

    let skor_A = parseNum(getField(rawRow, 'poin_a', 'skor_a'), 0);
    let skor_B = parseNum(getField(rawRow, 'poin_b', 'skor_b'), 0);
    let skor_C = parseNum(getField(rawRow, 'poin_c', 'skor_c'), 0);
    let skor_D = parseNum(getField(rawRow, 'poin_d', 'skor_d'), 0);
    let skor_E = parseNum(getField(rawRow, 'poin_e', 'skor_e'), 0);

    let kunci_jawaban = kunciExplicit;

    if (kategori === 'TWK' || kategori === 'TIU') {
      const scoreMap: Record<OptionLetter, number> = {
        A: skor_A,
        B: skor_B,
        C: skor_C,
        D: skor_D,
        E: skor_E,
      };

      // Format baru Paket_Soal_1.xlsx menentukan kunci lewat kolom POIN A..E bernilai 5
      const maxScore = Math.max(skor_A, skor_B, skor_C, skor_D, skor_E);
      if (maxScore > 0) {
        kunci_jawaban = deriveHighestScoreLetter(scoreMap);
      } else if (OPTION_LETTERS.includes(kunciExplicit as OptionLetter)) {
        kunci_jawaban = kunciExplicit;
        skor_A = kunci_jawaban === 'A' ? 5 : 0;
        skor_B = kunci_jawaban === 'B' ? 5 : 0;
        skor_C = kunci_jawaban === 'C' ? 5 : 0;
        skor_D = kunci_jawaban === 'D' ? 5 : 0;
        skor_E = kunci_jawaban === 'E' ? 5 : 0;
      } else {
        errors.push(
          `Baris ${lineNum} (${kategori}): Salah satu kolom POIN A–POIN E harus bernilai 5.`
        );
        return;
      }
    }

    let finalTkpStatus = statusCsv || 'tidak_berlaku';
    if (kategori === 'TKP') {
      const scoreMap: Record<OptionLetter, number> = {
        A: skor_A,
        B: skor_B,
        C: skor_C,
        D: skor_D,
        E: skor_E,
      };
      if (!kunci_jawaban) {
        kunci_jawaban = deriveHighestScoreLetter(scoreMap);
      }
      const check = validateSingleTkpQuestion({
        id: `import-${lineNum}`,
        paket,
        nomor,
        kategori: 'TKP',
        soal,
        options: { A: opsi_A, B: opsi_B, C: opsi_C, D: opsi_D, E: opsi_E },
        kunciJawaban: kunci_jawaban,
        scores: scoreMap,
        penjelasan,
        statusValidasiTkp: statusCsv,
      });
      finalTkpStatus = check.isValidDistribution ? 'valid' : 'perlu_tinjau';
    } else {
      finalTkpStatus = 'tidak_berlaku';
    }

    rows.push({
      paket,
      nomor,
      kategori,
      soal,
      soal_image,
      opsi_A,
      opsi_B,
      opsi_C,
      opsi_D,
      opsi_E,
      gambar_A,
      gambar_B,
      gambar_C,
      gambar_D,
      gambar_E,
      kunci_jawaban,
      skor_A,
      skor_B,
      skor_C,
      skor_D,
      skor_E,
      penjelasan,
      status_validasi_tkp: finalTkpStatus,
    });
  });

  return { rows, errors };
}
