'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  Layers,
  Loader2,
  LogIn,
  MessageCircle,
  Play,
  QrCode,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Navbar from '@/components/common/Navbar';
import PassingScoreSummary from '@/components/result/PassingScoreSummary';
import AccessCountdown from '@/components/common/AccessCountdown';

export interface StorePackageItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice: number | null;
  durationMinutes: number;
  counts: {
    TWK: number;
    TIU: number;
    TKP: number;
    total: number;
  };
  hasAccess: boolean;
  accessExpiresAt: string | null;
  pendingOrder: { id: string; orderCode: string } | null;
  attemptCount: number;
  latestAttemptId: string | null;
  latestScore: number | null;
}

interface StoreBundleItem {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice: number | null;
  packages: Array<{ id: string; name: string }>;
  includedPackageIds: string[];
  hasAccess: boolean;
  accessExpiresAt: string | null;
  pendingOrder: { id: string; orderCode: string } | null;
}

function formatRupiah(amount: number): string {
  if (amount === 0) return 'Gratis';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function StoreHomePage() {
  const router = useRouter();
  const { data: session } = useSession();

  const [packages, setPackages] = useState<StorePackageItem[]>([]);
  const [bundles, setBundles] = useState<StoreBundleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkingOutId, setCheckingOutId] = useState<string | null>(null);

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/packages', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memuat daftar paket.');
      }
      setPackages(data.packages || []);
      setBundles(data.bundles || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar paket.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPackages();
  }, [fetchPackages, session?.user?.email]);

  const handleCheckout = async (pkg: StorePackageItem | StoreBundleItem) => {
    const isBundle = 'includedPackageIds' in pkg;
    if (!session?.user) {
      await signIn('google', { callbackUrl: '/' });
      return;
    }

    if (pkg.hasAccess) {
      router.push(isBundle ? '/paket-saya' : `/ujian/${pkg.id}`);
      return;
    }

    if (pkg.pendingOrder) {
      router.push(`/checkout/${pkg.pendingOrder.id}`);
      return;
    }

    setCheckingOutId(pkg.id);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isBundle ? { bundleId: pkg.id } : { packageId: pkg.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.alreadyOwned) {
          await fetchPackages();
          return;
        }
        throw new Error(data.error || 'Gagal memproses checkout.');
      }

      if (data.freeActivated) {
        await fetchPackages();
        router.push(isBundle ? '/paket-saya' : `/ujian/${pkg.id}`);
        return;
      }

      if (data.order?.id) {
        router.push(`/checkout/${data.order.id}`);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Terjadi kesalahan saat checkout.');
    } finally {
      setCheckingOutId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar currentStep="store" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {/* Hero Banner */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-800 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300">
                <ShieldCheck className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                Simulasi Tryout CAT SKD CPNS Resmi &bull; TWK, TIU, TKP
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
                Siap Lolos Seleksi{' '}
                <span className="text-blue-700 dark:text-blue-400">CPNS</span> dengan Simulasi
                CAT Akurat
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                Pilih paket tryout pilihan Anda, bayar mudah via QRIS, dapatkan aktivasi akses
                langsung dari admin, dan kerjakan simulasi CAT 110 soal (100 menit) lengkap dengan
                perhitungan nilai otomatis serta pembahasan mendetail. Paket yang sudah dimiliki
                dapat dikerjakan ulang kapan saja!
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#katalog-paket"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Lihat Paket Tryout
                  <ArrowRight className="h-4 w-4" />
                </a>

                {!session?.user ? (
                  <button
                    type="button"
                    onClick={() => void signIn('google', { callbackUrl: '/' })}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <LogIn className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    Masuk dengan Google
                  </button>
                ) : (
                  <Link
                    href="/paket-saya"
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-bold text-blue-800 transition-colors hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200"
                  >
                    <Award className="h-4 w-4" />
                    Buka Paket &amp; Riwayat Saya
                  </Link>
                )}
              </div>
            </div>

            {/* Right: 4-Step Flow */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-5 dark:border-slate-800 dark:bg-slate-800/40">
                <h2 className="text-xs font-bold uppercase tracking-wider text-blue-900 dark:text-blue-300">
                  Cara Pembelian &amp; Akses Tryout
                </h2>
                <ol className="mt-4 space-y-3 text-xs sm:text-sm">
                  <li className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">
                      1
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        Login Akun Google &amp; Pilih Paket
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Pilih paket soal sesuai kebutuhan persiapan Anda.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">
                      2
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        Checkout &amp; Bayar via QRIS
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Scan QRIS pembayaran lalu konfirmasi otomatis ke WhatsApp Admin.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">
                      3
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        Admin Aktifkan Akses Paket
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Setelah dikonfirmasi, akses paket langsung aktif di akun Google Anda.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                      4
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        Kerjakan CBT, Lihat Pembahasan &amp; Ulangi
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Lihat skor &amp; pembahasan setelah submit, dan kerjakan ulang kapan saja!
                      </p>
                    </div>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-6 max-w-2xl">
          <PassingScoreSummary scoreTWK={0} scoreTIU={0} scoreTKP={0} totalScore={0} compact thresholdOnly />
        </div>

        {/* Catalog Packages Section */}
        <section id="katalog-paket" className="mt-10">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Daftar Paket Tryout CPNS
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Setiap paket dilengkapi timer 100 menit, pengacakan soal &amp; opsi, nilai otomatis,
                serta pembahasan lengkap.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchPackages()}
              className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 sm:self-auto"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Muat Ulang
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              <span>Memuat katalog paket tryout dari server...</span>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              <p className="font-bold">Gagal Memuat Paket</p>
              <p className="mt-1 text-xs">{error}</p>
            </div>
          ) : packages.length === 0 && bundles.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              Belum ada paket tryout yang dipublikasikan.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => {
                const isProcessing = checkingOutId === pkg.id;

                return (
                  <article
                    key={pkg.id}
                    className={`flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-2xs transition-all hover:shadow-md dark:bg-slate-900 ${
                      pkg.hasAccess
                        ? 'border-emerald-300 dark:border-emerald-800/80'
                        : pkg.pendingOrder
                          ? 'border-amber-300 dark:border-amber-800/80'
                          : 'border-slate-200 hover:border-blue-400 dark:border-slate-800 dark:hover:border-blue-700'
                    }`}
                  >
                    <div>
                      {/* Top Badge */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                          <Layers className="h-3.5 w-3.5" />
                          {pkg.counts.total} Soal SKD
                        </span>

                        {pkg.hasAccess ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Akses Aktif
                          </span>
                        ) : pkg.pendingOrder ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            <Clock className="h-3.5 w-3.5" />
                            Menunggu Konfirmasi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <Sparkles className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                            Tersedia
                          </span>
                        )}
                      </div>
                      {pkg.hasAccess && pkg.accessExpiresAt && (
                        <div className="mt-3">
                          <AccessCountdown expiresAt={pkg.accessExpiresAt} onExpire={() => void fetchPackages()} />
                        </div>
                      )}

                      {/* Title & Description */}
                      <h3 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
                        {pkg.name}
                      </h3>
                      <p className="mt-1.5 min-h-[40px] text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {pkg.description ||
                          'Simulasi Tryout CAT SKD CPNS lengkap dengan TWK, TIU, TKP dan pembahasan.'}
                      </p>

                      {/* Composition Pills */}
                      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-2 py-2 dark:border-slate-800 dark:bg-slate-800/60">
                          <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                            TWK
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {pkg.counts.TWK} Soal
                          </span>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-2 py-2 dark:border-slate-800 dark:bg-slate-800/60">
                          <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                            TIU
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {pkg.counts.TIU} Soal
                          </span>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-2 py-2 dark:border-slate-800 dark:bg-slate-800/60">
                          <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                            TKP
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {pkg.counts.TKP} Soal
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Price & Action Footer */}
                    <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <div className="mb-4 flex items-baseline justify-between">
                        <div>
                          {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                            <span className="block text-xs text-slate-400 line-through">
                              {formatRupiah(pkg.originalPrice)}
                            </span>
                          )}
                          <span className="text-2xl font-extrabold text-blue-700 dark:text-blue-400">
                            {formatRupiah(pkg.price)}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                          <Clock className="h-3.5 w-3.5" />
                          {pkg.durationMinutes} Menit
                        </span>
                      </div>

                      {pkg.hasAccess ? (
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() => void handleCheckout(pkg)}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
                          >
                            {pkg.attemptCount > 0 ? (
                              <>
                                <RotateCcw className="h-4 w-4" />
                                Kerjakan Lagi
                              </>
                            ) : (
                              <>
                                <Play className="h-4 w-4 fill-current" />
                                Kerjakan Tryout
                              </>
                            )}
                          </button>
                          {pkg.latestAttemptId && (
                            <Link
                              href={`/hasil/${pkg.latestAttemptId}`}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <Award className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                              Nilai Terakhir: {pkg.latestScore}/550 ({pkg.attemptCount}x dikerjakan)
                            </Link>
                          )}
                        </div>
                      ) : pkg.pendingOrder ? (
                        <Link
                          href={`/checkout/${pkg.pendingOrder.id}`}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-600"
                        >
                          <QrCode className="h-4 w-4" />
                          Lihat QRIS &amp; Konfirmasi WA
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={isProcessing || pkg.counts.total === 0}
                          onClick={() => void handleCheckout(pkg)}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:bg-blue-600 dark:hover:bg-blue-500"
                        >
                          {isProcessing ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Memproses Checkout...
                            </>
                          ) : !session?.user ? (
                            <>
                              <CreditCard className="h-4 w-4" />
                              Login &amp; Beli Paket
                            </>
                          ) : (
                            <>
                              <CreditCard className="h-4 w-4" />
                              Checkout Paket
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
              {bundles.map((bundle) => {
                const busy = checkingOutId === bundle.id;
                return (
                  <article key={bundle.id} className="flex flex-col justify-between rounded-2xl border border-violet-200 bg-white p-6 shadow-2xs dark:border-violet-900/70 dark:bg-slate-900">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-bold text-violet-800 dark:bg-violet-950/60 dark:text-violet-300"><Layers className="h-3.5 w-3.5" />BUNDEL · {bundle.packages.length} PAKET</span>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${bundle.hasAccess ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300'}`}>{bundle.hasAccess ? 'Akses Aktif' : 'Paket Hemat'}</span>
                      </div>
                      {bundle.hasAccess && bundle.accessExpiresAt && <div className="mt-3"><AccessCountdown expiresAt={bundle.accessExpiresAt} onExpire={() => void fetchPackages()} /></div>}
                      <h3 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">{bundle.name}</h3>
                      <p className="mt-1.5 min-h-10 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{bundle.description || 'Dapatkan akses ke beberapa paket tryout sekaligus.'}</p>
                      <div className="mt-4 flex flex-wrap gap-1.5">{bundle.packages.map((item) => <span key={item.id} className="rounded-md bg-violet-50 px-2 py-1 text-[11px] font-semibold text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">{item.name}</span>)}</div>
                    </div>
                    <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <div className="mb-4">{bundle.originalPrice && bundle.originalPrice > bundle.price && <span className="block text-xs text-slate-400 line-through">{formatRupiah(bundle.originalPrice)}</span>}<span className="text-2xl font-extrabold text-violet-700 dark:text-violet-400">{formatRupiah(bundle.price)}</span></div>
                      {bundle.hasAccess ? <Link href="/paket-saya" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white"><CheckCircle2 className="h-4 w-4" />Lihat Paket Saya</Link> : bundle.pendingOrder ? <Link href={`/checkout/${bundle.pendingOrder.id}`} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950"><QrCode className="h-4 w-4" />Lanjutkan Checkout</Link> : <button type="button" disabled={busy} onClick={() => void handleCheckout(bundle)} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-bold text-white hover:bg-violet-800 disabled:opacity-60">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}{session?.user ? 'Beli Bundel' : 'Login & Beli Bundel'}</button>}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Scoring Information Footer Card */}
        <section className="mt-10 rounded-2xl border border-blue-200/80 bg-blue-50/60 p-5 dark:border-blue-900/60 dark:bg-blue-950/30">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-blue-950 dark:text-blue-200">
                Sistem Penilaian Resmi SKD CPNS (Maksimal 550 Poin)
              </h3>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                <strong>TWK (30 Soal)</strong>: Benar +5, Salah/Kosong 0 (Maks 150) &bull;{' '}
                <strong>TIU (35 Soal)</strong>: Benar +5, Salah/Kosong 0 (Maks 175) &bull;{' '}
                <strong>TKP (45 Soal)</strong>: Skala 1–5 per opsi, Kosong 0 (Maks 225).
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-800 dark:text-blue-300">
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>Aktivasi cepat via konfirmasi WhatsApp Admin</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="mx-auto max-w-6xl px-4">
          AyoCPNS &bull; Platform Simulasi CBT Tryout CPNS (SKD: TWK, TIU, TKP)
        </div>
      </footer>
    </div>
  );
}
