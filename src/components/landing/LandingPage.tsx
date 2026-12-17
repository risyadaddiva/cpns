'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  ShieldCheck,
  Shuffle,
  Users,
} from 'lucide-react';
import Navbar from '@/components/common/Navbar';
import ActiveSessionBanner from '@/components/common/ActiveSessionBanner';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar currentStep="landing" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <ActiveSessionBanner />

        {/* Hero Section */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-800 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300">
                <ShieldCheck className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                Sistem Simulasi Computer Based Test (CBT) SKD
              </div>

              <div className="space-y-3">
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
                  Simulasi Tryout <span className="text-blue-700 dark:text-blue-400">CPNS</span>
                </h1>
                <p className="max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
                  Latih kesiapan menghadapi Seleksi Kompetensi Dasar (SKD) CPNS melalui antarmuka
                  ujian berbasis komputer yang akurat, responsif, dilengkapi pengacakan soal,
                  penghitung waktu mundur real-time, serta evaluasi dan pembahasan lengkap.
                </p>
              </div>

              {/* Key Metrics Pills */}
              <div className="grid grid-cols-3 gap-3 pt-1 sm:max-w-lg">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                    <FileText className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase">Jumlah Soal</span>
                  </div>
                  <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                    110 <span className="text-xs font-medium text-slate-500">Soal</span>
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                    <Clock className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase">Durasi</span>
                  </div>
                  <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                    100 <span className="text-xs font-medium text-slate-500">Menit</span>
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                    <Layers className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase">Paket</span>
                  </div>
                  <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                    5 <span className="text-xs font-medium text-slate-500">Paket</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/identitas"
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-blue-700 px-6 py-3.5 text-base font-bold text-white shadow-sm transition-all hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-500/30 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Mulai Tryoutf
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Shuffle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <span>Soal & opsi diacak otomatis setiap sesi</span>
                </div>
              </div>
            </div>

            {/* Right Column: Category Summary Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-5 dark:border-slate-800 dark:bg-slate-800/40 sm:p-6">
                <h2 className="text-sm font-bold uppercase tracking-wider text-blue-900 dark:text-blue-300">
                  Komposisi Materi Ujian SKD
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Terdiri atas tiga kategori kompetensi utama dalam satu sesi terpadu:
                </p>

                <div className="mt-4 space-y-3">
                  <div className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-700/70 dark:bg-slate-900">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-xs font-bold text-white">
                      TWK
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Tes Wawasan Kebangsaan
                        </h3>
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          30 Soal
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Nasionalisme, Integritas, Bela Negara, Pilar Negara, & Bahasa Negara.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-700/70 dark:bg-slate-900">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-xs font-bold text-white">
                      TIU
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Tes Intelegensi Umum
                        </h3>
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          35 Soal
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Kemampuan Verbal, Numerik (Berhitung & Deret), serta Penalaran Logis.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-700/70 dark:bg-slate-900">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500 text-xs font-bold text-white">
                      TKP
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Tes Karakteristik Pribadi
                        </h3>
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          45 Soal
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Pelayanan Publik, Jejaring Kerja, Sosial Budaya, TIK, Profesionalisme, & Anti Radikalisme.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Scoring System Section */}
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                Informasi Sistem Penilaian SKD
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                Perhitungan nilai dilakukan secara otomatis berdasarkan ketentuan setiap kategori soal
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* TWK Scoring */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/80 dark:text-blue-400">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Penilaian TWK
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">30 Butir Soal</p>
                  </div>
                </div>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                  Maks: 150
                </span>
              </div>
              <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Jawaban Benar
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">+5 Poin</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Jawaban Salah</span>
                  <span className="font-semibold text-slate-500">0 Poin</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Tidak Dijawab (Kosong)</span>
                  <span className="font-semibold text-slate-500">0 Poin</span>
                </li>
              </ul>
            </div>

            {/* TIU Scoring */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/80 dark:text-blue-400">
                    <BrainCircuit className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Penilaian TIU
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">35 Butir Soal</p>
                  </div>
                </div>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                  Maks: 175
                </span>
              </div>
              <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Jawaban Benar
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">+5 Poin</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Jawaban Salah</span>
                  <span className="font-semibold text-slate-500">0 Poin</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Tidak Dijawab (Kosong)</span>
                  <span className="font-semibold text-slate-500">0 Poin</span>
                </li>
              </ul>
            </div>

            {/* TKP Scoring */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/80 dark:text-blue-400">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Penilaian TKP
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">45 Butir Soal</p>
                  </div>
                </div>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                  Target Maks: 225
                </span>
              </div>
              <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    Rentang Bobot Opsi
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">1 s.d. 5 Poin</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Sistem Penilaian</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Sesuai Skor Opsi CSV
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Tidak Dijawab (Kosong)</span>
                  <span className="font-semibold text-slate-500">0 Poin</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-4 flex flex-col items-start justify-between gap-2 rounded-2xl border border-blue-200/80 bg-blue-50/70 px-5 py-3.5 text-xs text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200 sm:flex-row sm:items-center">
            <span>
              <strong>Total Nilai Maksimal Standar SKD: 550 Poin</strong> (TWK 150 + TIU 175 + TKP
              225). Waktu pengerjaan berlaku terpadu selama <strong>100 menit</strong> untuk seluruh
              110 soal.
            </span>
            <span className="font-semibold text-blue-700 dark:text-blue-300">
              Auto-Save &amp; Auto-Submit Aktif
            </span>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="mx-auto max-w-6xl px-4">
          Aplikasi Simulasi CBT Tryout CPNS &bull; Berjalan 100% di Sisi Client dengan Penyimpanan
          Progres Otomatis
        </div>
      </footer>
    </div>
  );
}
