'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { signIn, useSession } from 'next-auth/react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  Play,
  QrCode,
  RotateCcw,
} from 'lucide-react';
import Navbar from '@/components/common/Navbar';
import AccessCountdown from '@/components/common/AccessCountdown';
import { StorePackageItem } from '@/components/store/StoreHomePage';

interface AttemptItem {
  id: string;
  packageId: string;
  packageName: string;
  submittedAt: number;
  durationUsedSeconds: number;
  completionType: 'manual' | 'auto_submit';
  scoreTWK: number;
  scoreTIU: number;
  scoreTKP: number;
  totalScore: number;
}

interface OrderItem {
  id: string;
  orderCode: string;
  packageName: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export default function MyPackagesPage() {
  const { data: session, status: authStatus } = useSession();

  const [ownedPackages, setOwnedPackages] = useState<StorePackageItem[]>([]);
  const [attempts, setAttempts] = useState<AttemptItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pkgRes, attRes, ordRes] = await Promise.all([
        fetch('/api/packages', { cache: 'no-store' }),
        fetch('/api/attempts', { cache: 'no-store' }),
        fetch('/api/orders', { cache: 'no-store' }),
      ]);
      const pkgData = await pkgRes.json();
      const attData = await attRes.json();
      const ordData = await ordRes.json();

      if (pkgRes.ok) {
        setOwnedPackages(
          (pkgData.packages || []).filter((p: StorePackageItem) => p.hasAccess)
        );
      }
      if (attRes.ok) setAttempts(attData.attempts || []);
      if (ordRes.ok) setOrders(ordData.orders || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      void signIn('google', { callbackUrl: '/paket-saya' });
      return;
    }
    if (authStatus === 'authenticated') {
      void loadData();
    }
  }, [authStatus, loadData]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Paket &amp; Riwayat Tryout Saya
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Akun: <strong>{session?.user?.name}</strong> ({session?.user?.email})
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            <span>Memuat paket dan riwayat nilai Anda...</span>
          </div>
        ) : (
          <>
            {/* Owned Packages */}
            <section>
              <h2 className="mb-3 text-lg font-bold text-slate-900 dark:text-white">
                Paket Soal Aktif ({ownedPackages.length})
              </h2>
              {ownedPackages.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  Anda belum memiliki paket aktif. Silakan pilih paket di{' '}
                  <Link href="/" className="font-bold text-blue-700 underline dark:text-blue-400">
                    Katalog Paket
                  </Link>
                  .
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {ownedPackages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-white p-5 shadow-2xs dark:border-emerald-900/60 dark:bg-slate-900"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            Akses Aktif
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                            <Clock className="h-3.5 w-3.5" />
                            {pkg.durationMinutes} Menit
                          </span>
                        </div>
                        <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                          {pkg.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <Layers className="h-3.5 w-3.5 text-blue-600" />
                          {pkg.counts.TWK} TWK &bull; {pkg.counts.TIU} TIU &bull; {pkg.counts.TKP}{' '}
                          TKP ({pkg.counts.total} Soal)
                        </p>
                        {pkg.accessExpiresAt && <div className="mt-3"><AccessCountdown expiresAt={pkg.accessExpiresAt} onExpire={() => void loadData()} /></div>}
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <Link
                          href={`/ujian/${pkg.id}`}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                        >
                          {pkg.attemptCount > 0 ? (
                            <>
                              <RotateCcw className="h-4 w-4" />
                              Kerjakan Lagi
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4 fill-current" />
                              Mulai Kerjakan
                            </>
                          )}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Attempt History */}
            <section>
              <h2 className="mb-3 text-lg font-bold text-slate-900 dark:text-white">
                Riwayat Nilai &amp; Pembahasan ({attempts.length})
              </h2>
              {attempts.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  Belum ada riwayat pengerjaan tryout.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Paket</th>
                        <th className="px-4 py-3 font-semibold">Tanggal Selesai</th>
                        <th className="px-4 py-3 font-semibold">TWK</th>
                        <th className="px-4 py-3 font-semibold">TIU</th>
                        <th className="px-4 py-3 font-semibold">TKP</th>
                        <th className="px-4 py-3 font-semibold">Total</th>
                        <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {attempts.map((a) => (
                        <tr key={a.id}>
                          <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                            {a.packageName}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                            {new Date(a.submittedAt).toLocaleString('id-ID')}
                          </td>
                          <td className="px-4 py-3 font-mono font-semibold">{a.scoreTWK}</td>
                          <td className="px-4 py-3 font-mono font-semibold">{a.scoreTIU}</td>
                          <td className="px-4 py-3 font-mono font-semibold">{a.scoreTKP}</td>
                          <td className="px-4 py-3 font-mono font-extrabold text-blue-700 dark:text-blue-400">
                            {a.totalScore} / 550
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <Link
                                href={`/hasil/${a.id}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/70 dark:text-blue-300"
                              >
                                <BookOpen className="h-3.5 w-3.5" />
                                Hasil &amp; Pembahasan
                              </Link>
                              <Link
                                href={`/ujian/${a.packageId}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Ulangi
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Orders History */}
            {orders.length > 0 && (
              <section>
                <h2 className="mb-3 text-lg font-bold text-slate-900 dark:text-white">
                  Riwayat Pesanan ({orders.length})
                </h2>
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Kode Order</th>
                        <th className="px-4 py-3 font-semibold">Paket</th>
                        <th className="px-4 py-3 font-semibold">Nominal</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 text-right font-semibold">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {orders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">
                            {ord.orderCode}
                          </td>
                          <td className="px-4 py-3">{ord.packageName}</td>
                          <td className="px-4 py-3 font-semibold">
                            Rp {ord.amount.toLocaleString('id-ID')}
                          </td>
                          <td className="px-4 py-3">
                            {ord.status === 'approved' ? (
                              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                Aktif
                              </span>
                            ) : ord.status === 'rejected' ? (
                              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800 dark:bg-red-950 dark:text-red-300">
                                Ditolak
                              </span>
                            ) : (
                              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                Menunggu Konfirmasi
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link
                              href={`/checkout/${ord.id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              Buka
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
