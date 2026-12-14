import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';
import {
  groupQuestionsByCategory,
  groupQuestionsByPackage,
} from '@/lib/csvParser';
import { validateQuestionBank } from '@/lib/dataValidation';
import { mapDbQuestionToRaw, parseSpreadsheetBuffer } from '@/lib/questionMapper';
import {
  clampQuestionIndex,
  clearQuestionAnswer,
  computeSessionProgress,
  setQuestionAnswer,
  toggleQuestionFlag,
} from '@/lib/answerManager';
import {
  clearActiveSessionFromStorage,
  clearSetupDraft,
  clearTemporaryResult,
  createNewExamSession,
  loadActiveSessionFromStorage,
  loadSetupDraft,
  loadTemporaryResult,
  saveActiveSessionToStorage,
  saveSetupDraft,
  saveTemporaryResult,
} from '@/lib/examSessionManager';
import { evaluateExamSession } from '@/lib/scoringEngine';
import {
  createExamTimestamps,
  formatCountdownMMSS,
  getRemainingSeconds,
  getTimerUrgencyLevel,
} from '@/lib/timerManager';

const xlsxPath = path.resolve(__dirname, '../public/Paket_Soal_1.xlsx');
const xlsxBuffer = fs.readFileSync(xlsxPath);
const parsedImport = parseSpreadsheetBuffer(xlsxBuffer, 'Paket 1');
const allQuestions = parsedImport.rows.map((r, idx) =>
  mapDbQuestionToRaw(
    {
      _id: `Paket 1-${r.nomor || idx + 1}`,
      packageId: 'pkg-1',
      ...r,
    },
    'Paket 1'
  )
);

describe('Pengolahan Bank Soal Excel (Format Paket_Soal_1.xlsx) & Validasi TKP', () => {
  it('membaca tepat 110 soal tanpa error dari Paket_Soal_1.xlsx', () => {
    expect(parsedImport.errors).toHaveLength(0);
    expect(allQuestions).toHaveLength(110);

    const byCat = groupQuestionsByCategory(allQuestions);
    expect(byCat.TWK).toHaveLength(30);
    expect(byCat.TIU).toHaveLength(35);
    expect(byCat.TKP).toHaveLength(45);
  });

  it('memvalidasi seluruh 45 soal TKP pada Paket_Soal_1.xlsx memiliki distribusi lengkap 1..5', () => {
    const report = validateQuestionBank(allQuestions);
    const pkgSummary = report.packages['Paket 1'];

    expect(pkgSummary.totalQuestions).toBe(110);
    expect(pkgSummary.countTWK).toBe(30);
    expect(pkgSummary.countTIU).toBe(35);
    expect(pkgSummary.countTKP).toBe(45);
    expect(pkgSummary.canStartExam).toBe(true);
    expect(pkgSummary.tkpValidCount).toBe(45);
    expect(pkgSummary.tkpNeedsReviewCount).toBe(0);
    expect(pkgSummary.isTkpDistributionFullyStandard).toBe(true);
  });

  it('memastikan pengacakan soal terpisah per kategori, menjaga imageUrl, dan tidak membocorkan kunci jawaban', () => {
    const withImages = allQuestions.map((q, idx) =>
      idx === 0
        ? {
            ...q,
            soalImage: 'https://res.cloudinary.com/demo/image/upload/soal.png',
            optionImages: { A: 'https://res.cloudinary.com/demo/image/upload/opsiA.png' },
          }
        : q
    );

    const session = createNewExamSession('Peserta Uji', 'Paket 1', withImages, 1_700_000_000_000);
    expect(session.questions).toHaveLength(110);
    expect(session.questions.slice(0, 30).every((q) => q.kategori === 'TWK')).toBe(true);
    expect(session.questions.slice(30, 65).every((q) => q.kategori === 'TIU')).toBe(true);
    expect(session.questions.slice(65, 110).every((q) => q.kategori === 'TKP')).toBe(true);

    // Pastikan gambar soal & opsi ikut terbawa ke sesi ujian
    const firstQ = session.questions.find((q) => q.id === withImages[0].id)!;
    expect(firstQ.soalImage).toBe('https://res.cloudinary.com/demo/image/upload/soal.png');
    const optOrigA = firstQ.options.find((o) => o.originalKey === 'A')!;
    expect(optOrigA.imageUrl).toBe('https://res.cloudinary.com/demo/image/upload/opsiA.png');

    for (const q of session.questions) {
      expect('kunciJawaban' in q).toBe(false);
      expect('scores' in q).toBe(false);
      expect('penjelasan' in q).toBe(false);
    }
  });
});

describe('Sistem Penilaian (TWK, TIU, TKP) dengan Pengacakan Opsi A-E', () => {
  const byPackage = groupQuestionsByPackage(allQuestions);
  const bankMap = new Map(allQuestions.map((q) => [q.id, q]));

  it('Skenario 1: Jawaban benar seluruhnya & opsi TKP skor tertinggi menghasilkan 150 + 175 + 225 = 550', () => {
    const session = createNewExamSession('Andi Pratama', 'Paket 1', byPackage['Paket 1']);

    for (const sq of session.questions) {
      const raw = bankMap.get(sq.id)!;
      if (sq.kategori === 'TWK' || sq.kategori === 'TIU') {
        const targetOpt = sq.options.find((o) => o.originalKey === raw.kunciJawaban)!;
        session.answers[sq.id] = targetOpt.displayKey;
      } else {
        let bestOpt = sq.options[0];
        let bestScore = raw.scores[bestOpt.originalKey] ?? 0;
        for (const opt of sq.options) {
          const s = raw.scores[opt.originalKey] ?? 0;
          if (s > bestScore) {
            bestScore = s;
            bestOpt = opt;
          }
        }
        session.answers[sq.id] = bestOpt.displayKey;
      }
    }

    const result = evaluateExamSession(session, allQuestions, 'manual');
    expect(result.scoreTWK).toBe(150);
    expect(result.scoreTIU).toBe(175);
    expect(result.scoreTKP).toBe(225);
    expect(result.totalScore).toBe(550);
    expect(result.stats.twkCorrect).toBe(30);
    expect(result.stats.tiuCorrect).toBe(35);
    expect(result.stats.totalUnanswered).toBe(0);
  });

  it('Skenario 2: Jawaban salah seluruhnya pada TWK/TIU dan opsi terendah (1) pada TKP', () => {
    const session = createNewExamSession('Budi', 'Paket 1', byPackage['Paket 1']);

    for (const sq of session.questions) {
      const raw = bankMap.get(sq.id)!;
      if (sq.kategori === 'TWK' || sq.kategori === 'TIU') {
        const wrongOpt = sq.options.find((o) => o.originalKey !== raw.kunciJawaban)!;
        session.answers[sq.id] = wrongOpt.displayKey;
      } else {
        let minOpt = sq.options[0];
        let minScore = raw.scores[minOpt.originalKey] ?? 5;
        for (const opt of sq.options) {
          const s = raw.scores[opt.originalKey] ?? 5;
          if (s < minScore) {
            minScore = s;
            minOpt = opt;
          }
        }
        session.answers[sq.id] = minOpt.displayKey;
      }
    }

    const result = evaluateExamSession(session, allQuestions, 'manual');
    expect(result.scoreTWK).toBe(0);
    expect(result.scoreTIU).toBe(0);
    expect(result.scoreTKP).toBe(45);
    expect(result.totalScore).toBe(45);
  });

  it('Skenario 3: Jawaban kosong seluruhnya bernilai 0 tanpa error', () => {
    const session = createNewExamSession('Citra', 'Paket 1', byPackage['Paket 1']);
    const result = evaluateExamSession(session, allQuestions, 'auto_submit');

    expect(result.scoreTWK).toBe(0);
    expect(result.scoreTIU).toBe(0);
    expect(result.scoreTKP).toBe(0);
    expect(result.totalScore).toBe(0);
    expect(result.stats.totalUnanswered).toBe(110);
    expect(result.completionType).toBe('auto_submit');
  });
});

describe('Navigasi Soal, LocalStorage, Timer, dan Upload Excel Custom dengan Gambar', () => {
  it('menyimpan jawaban, ragu-ragu, dan timer berbasis timestamp yang tahan refresh', () => {
    let session = createNewExamSession('Eko', 'Paket 1', allQuestions);
    const q1 = session.questions[0];

    session.answers = setQuestionAnswer(session.answers, q1.id, 'B');
    session.flagged = toggleQuestionFlag(session.flagged, q1.id);
    session.currentIndex = clampQuestionIndex(session, 39);

    const prog = computeSessionProgress(session.questions, session.answers, session.flagged);
    expect(prog.answered).toBe(1);
    expect(prog.flagged).toBe(1);

    session.answers = clearQuestionAnswer(session.answers, q1.id);
    expect(session.answers[q1.id]).toBeUndefined();

    const t0 = 1_700_000_000_000;
    const { startTime, endTime } = createExamTimestamps(t0, 100);
    expect(formatCountdownMMSS(getRemainingSeconds(endTime, startTime))).toBe('100:00');
    expect(getTimerUrgencyLevel(899)).toBe('warning');
    expect(getTimerUrgencyLevel(299)).toBe('critical');
    expect(getTimerUrgencyLevel(0)).toBe('expired');
  });

  it('memulihkan sesi dari LocalStorage saat refresh dan membersihkannya saat selesai', () => {
    const mockLocal = new Map<string, string>();
    const mockSession = new Map<string, string>();
    const storageStub = (map: Map<string, string>) => ({
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => map.set(k, v),
      removeItem: (k: string) => map.delete(k),
      clear: () => map.clear(),
    });

    (globalThis as unknown as { window: unknown }).window = {
      localStorage: storageStub(mockLocal),
      sessionStorage: storageStub(mockSession),
    };

    try {
      saveSetupDraft({ participantName: 'Rizky', selectedPackage: 'Paket 1' });
      expect(loadSetupDraft()).toEqual({
        participantName: 'Rizky',
        selectedPackage: 'Paket 1',
      });

      const session = createNewExamSession('Rizky', 'Paket 1', allQuestions, 1_700_000_000_000);
      session.answers[session.questions[0].id] = 'C';
      saveActiveSessionToStorage(session);

      const restored = loadActiveSessionFromStorage();
      expect(restored?.participantName).toBe('Rizky');
      expect(restored?.answers[session.questions[0].id]).toBe('C');

      const result = evaluateExamSession(restored!, allQuestions, 'manual');
      clearActiveSessionFromStorage();
      saveTemporaryResult(result);

      expect(loadActiveSessionFromStorage()).toBeNull();
      expect(loadTemporaryResult()?.totalScore).toBe(result.totalScore);

      clearTemporaryResult();
      clearSetupDraft();
    } finally {
      delete (globalThis as unknown as { window?: unknown }).window;
    }
  });

  it('mem-parse file Excel format Paket_Soal_1.xlsx dengan kolom gambar opsional', () => {
    const rows = [
      {
        no: 1,
        kategori: 'TIU',
        Soal: 'Perhatikan pola gambar berikut:',
        gambar_soal: 'https://res.cloudinary.com/demo/image/upload/soal1.png',
        Pilihan_A: '',
        Pilihan_B: '',
        Pilihan_C: '',
        Pilihan_D: '',
        Pilihan_E: '',
        gambar_A: 'https://res.cloudinary.com/demo/image/upload/a.png',
        gambar_B: 'https://res.cloudinary.com/demo/image/upload/b.png',
        gambar_C: 'https://res.cloudinary.com/demo/image/upload/c.png',
        gambar_D: 'https://res.cloudinary.com/demo/image/upload/d.png',
        gambar_E: 'https://res.cloudinary.com/demo/image/upload/e.png',
        'POIN A': 0,
        'POIN B': 5,
        'POIN C': 0,
        'POIN D': 0,
        'POIN E': 0,
        penjelasan: 'Pola rotasi 90 derajat searah jarum jam.',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Soal');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;

    const parsed = parseSpreadsheetBuffer(buf, 'Paket Gambar');
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0].kunci_jawaban).toBe('B');
    expect(parsed.rows[0].soal_image).toBe('https://res.cloudinary.com/demo/image/upload/soal1.png');
    expect(parsed.rows[0].gambar_B).toBe('https://res.cloudinary.com/demo/image/upload/b.png');
  });
});
