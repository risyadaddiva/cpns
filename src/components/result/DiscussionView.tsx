'use client';

import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Info,
  XCircle,
} from 'lucide-react';
import { EvaluatedQuestionDetail, QuestionCategory } from '@/types/exam';

interface DiscussionViewProps {
  details: EvaluatedQuestionDetail[];
  onClose?: () => void;
}

type CategoryFilter = 'ALL' | QuestionCategory;
type StatusFilter = 'ALL' | 'ANSWERED' | 'UNANSWERED' | 'CORRECT' | 'WRONG' | 'TKP_MAX';

const ITEMS_PER_PAGE = 10;

export default function DiscussionView({ details, onClose }: DiscussionViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState<number>(1);

  const filteredDetails = useMemo(() => {
    return details.filter((item) => {
      if (categoryFilter !== 'ALL' && item.kategori !== categoryFilter) {
        return false;
      }
      if (statusFilter === 'ANSWERED' && !item.isAnswered) return false;
      if (statusFilter === 'UNANSWERED' && item.isAnswered) return false;
      if (statusFilter === 'CORRECT') {
        return item.kategori !== 'TKP' && item.isCorrect === true;
      }
      if (statusFilter === 'WRONG') {
        return item.kategori !== 'TKP' && item.isAnswered && item.isCorrect === false;
      }
      if (statusFilter === 'TKP_MAX') {
        return item.kategori === 'TKP' && item.earnedScore === item.maxPossibleScore;
      }
      return true;
    });
  }, [details, categoryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredDetails.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = filteredDetails.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const handleCategoryChange = (nextCat: CategoryFilter) => {
    setCategoryFilter(nextCat);
    setPage(1);
  };

  const handleStatusChange = (nextStatus: StatusFilter) => {
    setStatusFilter(nextStatus);
    setPage(1);
  };

  return (
    <section
      id="pembahasan-section"
      className="no-print mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-7"
    >
      {/* Header Pembahasan */}
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white dark:bg-blue-600">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
              Pembahasan Lengkap Soal Ujian
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan jawaban peserta, kunci jawaban TWK/TIU, bobot skor opsi TKP, dan penjelasan resmi CSV
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="self-start rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:self-center"
          >
            Sembunyikan Pembahasan
          </button>
        )}
      </div>

      {/* Filter Controls */}
      <div className="mt-5 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: 'ALL', label: 'Semua (110)' },
              { key: 'TWK', label: 'TWK (30)' },
              { key: 'TIU', label: 'TIU (35)' },
              { key: 'TKP', label: 'TKP (45)' },
            ] as Array<{ key: CategoryFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleCategoryChange(tab.key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                categoryFilter === tab.key
                  ? 'bg-blue-700 text-white dark:bg-blue-600'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'ALL', label: 'Semua Status' },
              { key: 'CORRECT', label: 'TWK/TIU Benar' },
              { key: 'WRONG', label: 'TWK/TIU Salah' },
              { key: 'TKP_MAX', label: 'TKP Poin Maks' },
              { key: 'UNANSWERED', label: 'Tidak Dijawab' },
            ] as Array<{ key: StatusFilter; label: string }>
          ).map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => handleStatusChange(st.key)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === st.key
                  ? 'border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-200'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Question Discussion Cards */}
      <div className="mt-6 space-y-5">
        {paginatedItems.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
            Tidak ada soal yang sesuai dengan filter pembahasan saat ini.
          </div>
        ) : (
          paginatedItems.map((item) => {
            const isTkp = item.kategori === 'TKP';

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/40 p-4 dark:border-slate-800 dark:bg-slate-800/30 sm:p-5"
              >
                {/* Item Top Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-blue-700 px-2.5 py-1 text-xs font-extrabold text-white dark:bg-blue-600">
                      No. {item.examNumber}
                    </span>
                    <span className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300">
                      {item.kategori}
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      (Kode Bank Soal: #{item.originalNumber})
                    </span>
                  </div>

                  {/* Score & Status Pill */}
                  <div className="flex items-center gap-2">
                    {!item.isAnswered ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <HelpCircle className="h-3.5 w-3.5" />
                        Tidak Dijawab (0 Poin)
                      </span>
                    ) : isTkp ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                        <Award className="h-3.5 w-3.5" />
                        Skor Diperoleh: +{item.earnedScore} Poin
                      </span>
                    ) : item.isCorrect ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Benar (+5 Poin)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800 dark:bg-red-950/80 dark:text-red-300">
                        <XCircle className="h-3.5 w-3.5" />
                        Salah (0 Poin)
                      </span>
                    )}
                  </div>
                </div>

                {/* Question Text & Image */}
                <div className="mt-3.5 space-y-3">
                  {item.soal && (
                    <p className="text-sm font-semibold leading-relaxed text-slate-900 dark:text-slate-100 sm:text-base">
                      {item.soal}
                    </p>
                  )}
                  {item.soalImage && (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-950">
                      <img
                        src={item.soalImage}
                        alt={`Gambar soal nomor ${item.examNumber}`}
                        className="max-h-72 w-auto rounded-lg object-contain"
                      />
                    </div>
                  )}
                </div>

                {/* Options List */}
                <div className="mt-4 space-y-2">
                  {item.options.map((opt) => {
                    const isPicked = item.selectedDisplayKey === opt.displayKey;
                    const isKey = !isTkp && opt.isCorrectKey;
                    const isHighestTkp = isTkp && opt.score === item.maxPossibleScore;

                    let cardClass =
                      'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300';

                    if (!isTkp) {
                      if (isKey) {
                        cardClass =
                          'border-emerald-400 bg-emerald-50/80 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100';
                      } else if (isPicked && !isKey) {
                        cardClass =
                          'border-red-400 bg-red-50/80 text-red-950 dark:border-red-700 dark:bg-red-950/40 dark:text-red-100';
                      }
                    } else {
                      if (isPicked) {
                        cardClass =
                          'border-blue-500 bg-blue-50/90 text-blue-950 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-100';
                      } else if (isHighestTkp) {
                        cardClass =
                          'border-emerald-300 bg-emerald-50/40 text-slate-800 dark:border-emerald-800/70 dark:bg-emerald-950/20 dark:text-slate-200';
                      }
                    }

                    return (
                      <div
                        key={opt.displayKey}
                        className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-xs sm:flex-row sm:items-center sm:text-sm ${cardClass}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-900/10 text-xs font-extrabold dark:bg-white/10">
                            {opt.displayKey}
                          </span>
                          <div className="space-y-1.5">
                            {opt.text && <p className="font-medium leading-relaxed">{opt.text}</p>}
                            {opt.imageUrl && (
                              <img
                                src={opt.imageUrl}
                                alt={`Gambar opsi ${opt.displayKey}`}
                                className="max-h-36 w-auto rounded-lg border border-slate-200 bg-white object-contain p-1 dark:border-slate-700"
                              />
                            )}
                            {opt.originalKey !== opt.displayKey && (
                              <span className="inline-block text-[10px] text-slate-500 dark:text-slate-400">
                                Opsi Asli: {opt.originalKey}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-8 sm:pl-0">
                          {isPicked && (
                            <span className="rounded-md bg-blue-700 px-2 py-0.5 text-[11px] font-bold text-white dark:bg-blue-600">
                              Jawaban Anda
                            </span>
                          )}
                          {!isTkp && isKey && (
                            <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                              Kunci Jawaban
                            </span>
                          )}
                          <span
                            className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                              opt.score === 5
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            Skor: {opt.score}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Summary Strip & Explanation */}
                <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs leading-relaxed text-slate-800 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-200">
                  <div className="mb-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold text-blue-900 dark:text-blue-300">
                    <span>
                      Pilihan Anda:{' '}
                      <strong>
                        {item.selectedDisplayKey
                          ? `${item.selectedDisplayKey} (Opsi CSV ${item.selectedOriginalKey})`
                          : 'Tidak Dijawab'}
                      </strong>
                    </span>
                    {!isTkp ? (
                      <span>
                        Kunci Jawaban:{' '}
                        <strong>
                          {item.correctDisplayKey} (Opsi CSV {item.correctOriginalKey})
                        </strong>
                      </span>
                    ) : (
                      <span>
                        Skor Pilihan Anda: <strong>{item.earnedScore} Poin</strong>
                      </span>
                    )}
                  </div>

                  <div className="flex items-start gap-2 pt-1 text-slate-700 dark:text-slate-300">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                    <p>{item.penjelasan}</p>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Halaman <strong>{safePage}</strong> dari <strong>{totalPages}</strong> ({filteredDetails.length} soal ditampilkan)
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ChevronLeft className="h-4 w-4" />
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Selanjutnya
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
