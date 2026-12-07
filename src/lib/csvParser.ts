import {
  OPTION_LETTERS,
  OptionLetter,
  QuestionCategory,
  RawBankQuestion,
} from '@/types/exam';

const EXPECTED_HEADERS = [
  'paket',
  'nomor',
  'kategori',
  'soal',
  'opsi_A',
  'opsi_B',
  'opsi_C',
  'opsi_D',
  'opsi_E',
  'kunci_jawaban',
  'skor_A',
  'skor_B',
  'skor_C',
  'skor_D',
  'skor_E',
  'penjelasan',
  'status_validasi_tkp',
] as const;

/**
 * Parser CSV sesuai standar RFC 4180 yang mendukung tanda kutip ganda,
 * koma di dalam teks, baris baru di dalam kutip, escaped quotes (""), dan UTF-8 BOM.
 */
export function parseRawCsvRows(csvContent: string): string[][] {
  const cleaned = csvContent.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i];
    const nextChar = cleaned[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField);
        if (currentRow.some((cell) => cell.trim() !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField);
        if (currentRow.some((cell) => cell.trim() !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some((cell) => cell.trim() !== '')) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function parseScoreValue(raw: string | undefined): number | null {
  if (raw === undefined || raw.trim() === '') return null;
  const parsed = Number(raw.trim());
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Mengubah isi teks CSV menjadi daftar objek RawBankQuestion tanpa memodifikasi
 * kunci jawaban ataupun mengarang skor pengganti.
 */
export function parseQuestionBankCsv(csvContent: string): RawBankQuestion[] {
  const rows = parseRawCsvRows(csvContent);
  if (rows.length < 2) {
    throw new Error('File CSV bank soal kosong atau tidak memiliki baris data.');
  }

  const headerRow = rows[0].map((h) => h.trim());
  const headerIndexMap: Record<string, number> = {};
  headerRow.forEach((col, idx) => {
    headerIndexMap[col] = idx;
  });

  for (const requiredCol of EXPECTED_HEADERS) {
    if (!(requiredCol in headerIndexMap)) {
      throw new Error(`Kolom wajib "${requiredCol}" tidak ditemukan pada header CSV.`);
    }
  }

  const questions: RawBankQuestion[] = [];

  for (let rowIdx = 1; rowIdx < rows.length; rowIdx++) {
    const row = rows[rowIdx];
    const getCol = (name: (typeof EXPECTED_HEADERS)[number]): string =>
      (row[headerIndexMap[name]] ?? '').trim();

    const paket = getCol('paket');
    const nomorRaw = Number(getCol('nomor'));
    const nomor = Number.isFinite(nomorRaw) ? nomorRaw : rowIdx;
    const kategoriRaw = getCol('kategori').toUpperCase() as QuestionCategory;

    const options: Record<OptionLetter, string> = {
      A: getCol('opsi_A'),
      B: getCol('opsi_B'),
      C: getCol('opsi_C'),
      D: getCol('opsi_D'),
      E: getCol('opsi_E'),
    };

    const scores: Record<OptionLetter, number | null> = {
      A: parseScoreValue(row[headerIndexMap['skor_A']]),
      B: parseScoreValue(row[headerIndexMap['skor_B']]),
      C: parseScoreValue(row[headerIndexMap['skor_C']]),
      D: parseScoreValue(row[headerIndexMap['skor_D']]),
      E: parseScoreValue(row[headerIndexMap['skor_E']]),
    };

    questions.push({
      id: `${paket}-${nomor}`,
      paket,
      nomor,
      kategori: kategoriRaw,
      soal: getCol('soal'),
      options,
      kunciJawaban: getCol('kunci_jawaban').toUpperCase(),
      scores,
      penjelasan: getCol('penjelasan'),
      statusValidasiTkp: getCol('status_validasi_tkp'),
    });
  }

  return questions;
}

/**
 * Mengelompokkan soal berdasarkan nama paket (Paket 1 .. Paket 5).
 */
export function groupQuestionsByPackage(
  questions: RawBankQuestion[]
): Record<string, RawBankQuestion[]> {
  return questions.reduce<Record<string, RawBankQuestion[]>>((acc, q) => {
    if (!acc[q.paket]) {
      acc[q.paket] = [];
    }
    acc[q.paket].push(q);
    return acc;
  }, {});
}

/**
 * Mengelompokkan soal dalam satu paket berdasarkan kategori (TWK, TIU, TKP).
 */
export function groupQuestionsByCategory(
  questions: RawBankQuestion[]
): Record<QuestionCategory, RawBankQuestion[]> {
  const grouped: Record<QuestionCategory, RawBankQuestion[]> = {
    TWK: [],
    TIU: [],
    TKP: [],
  };

  for (const q of questions) {
    if (q.kategori === 'TWK' || q.kategori === 'TIU' || q.kategori === 'TKP') {
      grouped[q.kategori].push(q);
    }
  }

  return grouped;
}

// Cache di memori client agar pembacaan CSV efisien dan terpisah dari state/LocalStorage sesi ujian
let cachedQuestions: RawBankQuestion[] | null = null;

export async function fetchAndParseQuestionBank(
  csvUrl = '/Bank_Soal_CPNS_Normalisasi.csv'
): Promise<RawBankQuestion[]> {
  if (cachedQuestions) {
    return cachedQuestions;
  }

  const response = await fetch(csvUrl, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Gagal memuat file CSV bank soal (${response.status}).`);
  }

  const csvText = await response.text();
  const parsed = parseQuestionBankCsv(csvText);
  cachedQuestions = parsed;
  return parsed;
}

export function clearQuestionBankCache(): void {
  cachedQuestions = null;
}

export { OPTION_LETTERS };
