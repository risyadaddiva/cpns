'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, ArrowRight, UserCheck } from 'lucide-react';
import Navbar from '@/components/common/Navbar';
import ActiveSessionBanner from '@/components/common/ActiveSessionBanner';
import { useExam } from '@/context/ExamContext';

export default function ParticipantForm() {
  const router = useRouter();
  const { isInitialized, setupDraft, updateParticipantName } = useExam();

  const [nameInput, setNameInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isInitialized && setupDraft.participantName) {
      setNameInput(setupDraft.participantName);
    }
  }, [isInitialized, setupDraft.participantName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) {
      setErrorMsg('Nama lengkap wajib diisi sebelum melanjutkan ke pemilihan paket ujian.');
      return;
    }

    setErrorMsg(null);
    updateParticipantName(cleaned);
    router.push('/paket');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar currentStep="identitas" />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        <ActiveSessionBanner />

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="mb-6 flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950/80 dark:text-blue-400">
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Tahap 1 dari 3
              </span>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                Identitas Peserta Ujian
              </h1>
            </div>
          </div>

          <p className="mb-6 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Masukkan nama lengkap Anda sesuai identitas peserta. Nama ini akan ditampilkan pada
            header lembar pengerjaan ujian CBT serta lembar sertifikat hasil simulasi tryout.
          </p>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="participant-name"
                className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Nama Lengkap Peserta <span className="text-red-600">*</span>
              </label>
              <input
                id="participant-name"
                type="text"
                autoFocus
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (errorMsg && e.target.value.trim()) {
                    setErrorMsg(null);
                  }
                }}
                placeholder="Contoh: Budi Santoso, S.Kom."
                maxLength={80}
                className={`w-full rounded-xl border bg-white px-4 py-3 text-base text-slate-900 shadow-2xs transition-colors placeholder:text-slate-400 focus:outline-none focus:ring-3 dark:bg-slate-800/90 dark:text-white dark:placeholder:text-slate-500 ${
                  errorMsg
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500'
                    : 'border-slate-300 focus:border-blue-600 focus:ring-blue-500/20 dark:border-slate-700 dark:focus:border-blue-500'
                }`}
              />
              {errorMsg && (
                <div
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row">
              <Link
                href="/"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" />
                Kembali ke Beranda
              </Link>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800 focus:outline-none focus:ring-3 focus:ring-blue-500/30 dark:bg-blue-600 dark:hover:bg-blue-500 sm:w-auto"
              >
                Lanjut Pilih Paket
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
