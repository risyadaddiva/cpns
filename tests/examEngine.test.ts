import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  groupQuestionsByCategory,
  groupQuestionsByPackage,
  parseQuestionBankCsv,
} from '@/lib/csvParser';
import { validateQuestionBank } from '@/lib/dataValidation';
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

const csvPath = path.resolve(__dirname, '../public/Bank_Soal_CPNS_Normalisasi.csv');
const csvRaw = fs.readFileSync(csvPath, 'utf-8');

describe('Pengolahan Bank Soal CSV & Validasi TKP', () => {
  const allQuestions = parseQuestionBankCsv(csvRaw);
  const report = validateQuestionBank(allQuestions);
  const byPackage = groupQuestionsByPackage(allQuestions);

  it('membaca tepat 550 soal yang terbagi menjadi 5 paket', () => {
    expect(allQuestions).toHaveLength(550);
    expect(report.packageNames).toEqual([
      'Paket 1',
      'Paket 2',
      'Paket 3',
      'Paket 4',
      'Paket 5',
    ]);
    expect(report.isBankStructurallyValid).toBe(true);
  });

  it('memastikan setiap paket memiliki tepat 110 soal (30 TWK, 35 TIU, 45 TKP)', () => {
    for (const pkgName of report.packageNames) {
      const pkgSummary = report.packages[pkgName];
      expect(pkgSummary.totalQuestions).toBe(110);
      expect(pkgSummary.countTWK).toBe(30);
      expect(pkgSummary.countTIU).toBe(35);
      expect(pkgSummary.countTKP).toBe(45);
      expect(pkgSummary.canStartExam).toBe(true);
    }
  });

  it('mendeteksi tepat 55 soal TKP valid (1..5) dan 170 soal TKP perlu_tinjau tanpa crash atau mengarang skor', () => {
    expect(report.totalTkpQuestions).toBe(225);
    expect(report.totalTkpValid).toBe(55);
    expect(report.totalTkpNeedsReview).toBe(170);
    expect(report.hasTkpDistributionWarnings).toBe(true);
    expect(report.allTkpIssues).toHaveLength(170);

    for (const pkgName of report.packageNames) {
      const pkg = report.packages[pkgName];
      expect(pkg.tkpValidCount).toBe(11);
      expect(pkg.tkpNeedsReviewCount).toBe(34);
      expect(pkg.isTkpDistributionFullyStandard).toBe(false);
    }
  });

  it('memastikan pengacakan soal terpisah per kategori dan tidak menyimpan kunci jawaban di sesi ujian', () => {
    const pkg1 = byPackage['Paket 1'];
    const session = createNewExamSession('Peserta Uji', 'Paket 1', pkg1, 1_700_000_000_000);

    expect(session.questions).toHaveLength(110);

    // 1..30 harus TWK, 31..65 harus TIU, 66..110 harus TKP
    expect(session.questions.slice(0, 30).every((q) => q.kategori === 'TWK')).toBe(true);
    expect(session.questions.slice(30, 65).every((q) => q.kategori === 'TIU')).toBe(true);
    expect(session.questions.slice(65, 110).every((q) => q.kategori === 'TKP')).toBe(true);

    // Pastikan tidak ada properti kunci jawaban, skor, atau penjelasan bocor di objek sesi
    for (const q of session.questions) {
      expect('kunciJawaban' in q).toBe(false);
      expect('scores' in q).toBe(false);
      expect('penjelasan' in q).toBe(false);
    }
    const serialized = JSON.stringify(session);
    expect(serialized).not.toContain('"kunciJawaban":');
    expect(serialized).not.toContain('"penjelasan":');
    expect(serialized).not.toContain('"scores":');
  });
});

describe('Sistem Penilaian (TWK, TIU, TKP) dengan Pengacakan Opsi A-E', () => {
  const allQuestions = parseQuestionBankCsv(csvRaw);
  const byPackage = groupQuestionsByPackage(allQuestions);
  const bankMap = new Map(allQuestions.map((q) => [q.id, q]));

  it('Skenario 1: Jawaban benar seluruhnya & opsi TKP skor tertinggi menghasilkan 150 + 175 + 225 = 550 meski soal & opsi diacak', () => {
    for (const pkgName of ['Paket 1', 'Paket 2', 'Paket 3', 'Paket 4', 'Paket 5']) {
      const session = createNewExamSession('Andi Pratama', pkgName, byPackage[pkgName]);

      for (const sq of session.questions) {
        const raw = bankMap.get(sq.id)!;
        if (sq.kategori === 'TWK' || sq.kategori === 'TIU') {
          const targetOpt = sq.options.find((o) => o.originalKey === raw.kunciJawaban)!;
          session.answers[sq.id] = targetOpt.displayKey;
        } else {
          // Pilih opsi TKP dengan skor tertinggi pada CSV asli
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
    }
  });

  it('Skenario 2: Jawaban salah seluruhnya pada TWK/TIU dan opsi skor terendah pada TKP', () => {
    const session = createNewExamSession('Budi', 'Paket 2', byPackage['Paket 2']);

    let expectedTkpMinSum = 0;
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
        expectedTkpMinSum += minScore;
        session.answers[sq.id] = minOpt.displayKey;
      }
    }

    const result = evaluateExamSession(session, allQuestions, 'manual');
    expect(result.scoreTWK).toBe(0);
    expect(result.scoreTIU).toBe(0);
    expect(result.scoreTKP).toBe(expectedTkpMinSum);
    expect(result.totalScore).toBe(expectedTkpMinSum);
    expect(result.stats.twkWrong).toBe(30);
    expect(result.stats.tiuWrong).toBe(35);
  });

  it('Skenario 3: Jawaban kosong seluruhnya bernilai 0 tanpa error', () => {
    const session = createNewExamSession('Citra', 'Paket 3', byPackage['Paket 3']);
    const result = evaluateExamSession(session, allQuestions, 'auto_submit');

    expect(result.scoreTWK).toBe(0);
    expect(result.scoreTIU).toBe(0);
    expect(result.scoreTKP).toBe(0);
    expect(result.totalScore).toBe(0);
    expect(result.stats.totalAnswered).toBe(0);
    expect(result.stats.totalUnanswered).toBe(110);
    expect(result.completionType).toBe('auto_submit');
  });

  it('Skenario 4: Kombinasi sebagian benar, sebagian salah, sebagian kosong, dan variasi bobot TKP', () => {
    const session = createNewExamSession('Dewi', 'Paket 4', byPackage['Paket 4']);
    const groupedSession = groupQuestionsByCategory(byPackage['Paket 4']);
    expect(groupedSession.TWK).toHaveLength(30);

    // Jawab 10 TWK benar, 5 TWK salah, 15 kosong -> scoreTWK = 50
    const twkItems = session.questions.filter((q) => q.kategori === 'TWK');
    twkItems.slice(0, 10).forEach((sq) => {
      const raw = bankMap.get(sq.id)!;
      session.answers[sq.id] = sq.options.find((o) => o.originalKey === raw.kunciJawaban)!.displayKey;
    });
    twkItems.slice(10, 15).forEach((sq) => {
      const raw = bankMap.get(sq.id)!;
      session.answers[sq.id] = sq.options.find((o) => o.originalKey !== raw.kunciJawaban)!.displayKey;
    });

    // Jawab 20 TIU benar, 15 kosong -> scoreTIU = 100
    const tiuItems = session.questions.filter((q) => q.kategori === 'TIU');
    tiuItems.slice(0, 20).forEach((sq) => {
      const raw = bankMap.get(sq.id)!;
      session.answers[sq.id] = sq.options.find((o) => o.originalKey === raw.kunciJawaban)!.displayKey;
    });

    // Jawab 25 TKP dengan opsi display 'A', 20 TKP kosong
    const tkpItems = session.questions.filter((q) => q.kategori === 'TKP');
    let expectedTkp = 0;
    tkpItems.slice(0, 25).forEach((sq) => {
      const raw = bankMap.get(sq.id)!;
      const optA = sq.options.find((o) => o.displayKey === 'A')!;
      session.answers[sq.id] = 'A';
      expectedTkp += raw.scores[optA.originalKey] ?? 0;
    });

    const result = evaluateExamSession(session, allQuestions, 'manual');
    expect(result.scoreTWK).toBe(50);
    expect(result.scoreTIU).toBe(100);
    expect(result.scoreTKP).toBe(expectedTkp);
    expect(result.totalScore).toBe(150 + expectedTkp);
    expect(result.stats.totalAnswered).toBe(15 + 20 + 25);
    expect(result.stats.totalUnanswered).toBe(110 - 60);

    // TKP tidak boleh memiliki status benar/salah boolean
    const tkpDetails = result.details.filter((d) => d.kategori === 'TKP');
    expect(tkpDetails.every((d) => d.isCorrect === null)).toBe(true);
  });
});

describe('Navigasi Soal, Penyimpanan Jawaban, Penandaan, dan Timer 100 Menit', () => {
  const allQuestions = parseQuestionBankCsv(csvRaw);
  const pkg5 = groupQuestionsByPackage(allQuestions)['Paket 5'];

  it('menyimpan jawaban, mendukung ganti jawaban, ragu-ragu, dan navigasi soal secara akurat', () => {
    let session = createNewExamSession('Eko', 'Paket 5', pkg5);
    const q1 = session.questions[0];
    const q40 = session.questions[39];

    session.answers = setQuestionAnswer(session.answers, q1.id, 'B');
    session.flagged = toggleQuestionFlag(session.flagged, q1.id);
    session.currentIndex = clampQuestionIndex(session, 39);
    session.answers = setQuestionAnswer(session.answers, q40.id, 'D');

    // Ganti jawaban q1 dari B ke E setelah berpindah kategori
    session.answers = setQuestionAnswer(session.answers, q1.id, 'E');
    expect(session.answers[q1.id]).toBe('E');
    expect(session.answers[q40.id]).toBe('D');
    expect(session.flagged[q1.id]).toBe(true);

    const prog = computeSessionProgress(session.questions, session.answers, session.flagged);
    expect(prog.answered).toBe(2);
    expect(prog.unanswered).toBe(108);
    expect(prog.flagged).toBe(1);

    // Kosongkan jawaban & hapus flag
    session.answers = clearQuestionAnswer(session.answers, q1.id);
    session.flagged = toggleQuestionFlag(session.flagged, q1.id);
    expect(session.answers[q1.id]).toBeUndefined();
    expect(session.flagged[q1.id]).toBeUndefined();
  });

  it('menjalankan timer 100:00 berbasis timestamp yang tahan refresh serta level peringatan <15m dan <5m', () => {
    const t0 = 1_700_000_000_000;
    const { startTime, endTime } = createExamTimestamps(t0, 100);

    // Saat baru mulai: 100:00
    const remStart = getRemainingSeconds(endTime, startTime);
    expect(remStart).toBe(6000);
    expect(formatCountdownMMSS(remStart)).toBe('100:00');
    expect(getTimerUrgencyLevel(remStart)).toBe('normal');

    // Setelah 40 menit berjalan lalu halaman direfresh: sisa 60:00 (tidak kembali ke 100:00)
    const after40Min = t0 + 40 * 60 * 1000;
    const rem40 = getRemainingSeconds(endTime, after40Min);
    expect(formatCountdownMMSS(rem40)).toBe('60:00');

    // Sisa 14 menit 59 detik -> warning (< 15 menit)
    const remWarning = getRemainingSeconds(endTime, endTime - 899 * 1000);
    expect(formatCountdownMMSS(remWarning)).toBe('14:59');
    expect(getTimerUrgencyLevel(remWarning)).toBe('warning');

    // Sisa 4 menit 59 detik -> critical (< 5 menit)
    const remCritical = getRemainingSeconds(endTime, endTime - 299 * 1000);
    expect(formatCountdownMMSS(remCritical)).toBe('04:59');
    expect(getTimerUrgencyLevel(remCritical)).toBe('critical');

    // Waktu habis -> 00:00 (expired)
    const remExpired = getRemainingSeconds(endTime, endTime + 500);
    expect(remExpired).toBe(0);
    expect(formatCountdownMMSS(remExpired)).toBe('00:00');
    expect(getTimerUrgencyLevel(remExpired)).toBe('expired');
  });

  it('memulihkan sesi dari LocalStorage saat refresh dan membersihkan sesi setelah selesai', () => {
    const mockLocal = new Map<string, string>();
    const mockSession = new Map<string, string>();
    const storageStub = (map: Map<string, string>) => ({
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
      removeItem: (k: string) => {
        map.delete(k);
      },
      clear: () => map.clear(),
    });

    (globalThis as unknown as { window: unknown }).window = {
      localStorage: storageStub(mockLocal),
      sessionStorage: storageStub(mockSession),
    };

    try {
      saveSetupDraft({ participantName: 'Rizky', selectedPackage: 'Paket 5' });
      expect(loadSetupDraft()).toEqual({
        participantName: 'Rizky',
        selectedPackage: 'Paket 5',
      });

      const session = createNewExamSession('Rizky', 'Paket 5', pkg5, 1_700_000_000_000);
      session.answers[session.questions[0].id] = 'C';
      session.flagged[session.questions[2].id] = true;
      session.currentIndex = 12;

      saveActiveSessionToStorage(session);

      const restored = loadActiveSessionFromStorage();
      expect(restored).not.toBeNull();
      expect(restored?.participantName).toBe('Rizky');
      expect(restored?.endTime).toBe(session.endTime);
      expect(restored?.currentIndex).toBe(12);
      expect(restored?.answers[session.questions[0].id]).toBe('C');
      expect(restored?.flagged[session.questions[2].id]).toBe(true);
      expect(restored?.questions.map((q) => q.id)).toEqual(session.questions.map((q) => q.id));

      // Evaluasi dan hapus sesi aktif dari LocalStorage
      const result = evaluateExamSession(restored!, allQuestions, 'manual');
      clearActiveSessionFromStorage();
      saveTemporaryResult(result);

      expect(loadActiveSessionFromStorage()).toBeNull();
      expect(loadTemporaryResult()?.totalScore).toBe(result.totalScore);

      // Bersihkan semuanya saat kembali ke Beranda
      clearTemporaryResult();
      clearSetupDraft();
      expect(loadTemporaryResult()).toBeNull();
      expect(loadSetupDraft()).toEqual({ participantName: '', selectedPackage: '' });
    } finally {
      delete (globalThis as unknown as { window?: unknown }).window;
    }
  });

  it('menangani data skor TKP rusak/kosong/di luar rentang tanpa menyebabkan aplikasi crash', () => {
    const customCsv = [
      'paket,nomor,kategori,soal,opsi_A,opsi_B,opsi_C,opsi_D,opsi_E,kunci_jawaban,skor_A,skor_B,skor_C,skor_D,skor_E,penjelasan,status_validasi_tkp',
      'Paket Uji,1,TKP,Soal uji 1,A,B,C,D,E,A,5,,3,2,1,Penjelasan 1,perlu_tinjau',
      'Paket Uji,2,TKP,Soal uji 2,A,B,C,D,E,A,6,4,3,2,0,Penjelasan 2,perlu_tinjau',
    ].join('\n');

    const parsed = parseQuestionBankCsv(customCsv);
    const rep = validateQuestionBank(parsed);
    expect(rep.totalTkpNeedsReview).toBe(2);
    expect(rep.allTkpIssues[0].issueType).toBe('missing_score');
    expect(rep.allTkpIssues[1].issueType).toBe('out_of_range');
  });
});
