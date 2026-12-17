'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useSession, signIn } from 'next-auth/react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  MessageCircle,
  Play,
  QrCode,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import Navbar from '@/components/common/Navbar';

interface OrderDetail {
  id: string;
  orderCode: string;
  packageId: string;
  packageName: string;
  isBundle: boolean;
  includedPackageIds: string[];
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  userName: string;
  userEmail: string;
  createdAt: string;
}

interface CheckoutSettings {
  storeName: string;
  whatsappNumber: string;
  qrisMerchantName: string;
  qrisImageUrl: string;
  paymentInstructions: string;
}

function formatRupiah(val: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val);
}

export default function CheckoutOrderPage() {
  const params = useParams<{ orderId: string }>();
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [settings, setSettings] = useState<CheckoutSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!params?.orderId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${params.orderId}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memuat halaman checkout.');
      }
      setOrder(data.order);
      setSettings(data.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail pesanan.');
    } finally {
      setLoading(false);
    }
  }, [params?.orderId]);

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      void signIn('google', { callbackUrl: `/checkout/${params?.orderId}` });
      return;
    }
    if (authStatus === 'authenticated') {
      void loadOrder();
    }
  }, [authStatus, loadOrder, params?.orderId]);

  const handleCopyCode = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.orderCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  if (authStatus === 'loading' || loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navbar />
        <div className="flex flex-1 items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          <span>Memuat rincian pembayaran QRIS...</span>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navbar />
        <main className="mx-auto max-w-xl flex-1 px-4 py-10">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            <p className="font-bold">Pesanan Tidak Dapat Dibuka</p>
            <p className="mt-1 text-xs">{error || 'Order tidak ditemukan.'}</p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Katalog
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const waNumber = settings?.whatsappNumber || '6281234567890';
  const waText = encodeURIComponent(
    `Halo Admin ${settings?.storeName || 'AyoCPNS'}, saya ingin konfirmasi pembayaran paket tryout:\n\n` +
      `• Kode Pesanan: ${order.orderCode}\n` +
      `• Nama: ${order.userName}\n` +
      `• Email Google: ${order.userEmail}\n` +
      `• ${order.isBundle ? 'Bundel' : 'Paket'}: ${order.packageName}\n` +
      `• Nominal: ${formatRupiah(order.amount)}\n\n` +
      `Mohon untuk diaktifkan akses paketnya. Terima kasih.`
  );
  const waUrl = `https://wa.me/${waNumber}?text=${waText}`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 dark:text-slate-400 dark:hover:text-blue-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Katalog Paket
          </Link>

          <button
            type="button"
            onClick={() => void loadOrder()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Cek Status Akses
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          {/* Order Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5 dark:border-slate-800">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Checkout Pembayaran QRIS
              </span>
              <h1 className="mt-0.5 text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                {order.packageName}
              </h1>
            </div>

            {order.status === 'approved' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Disetujui &amp; Akses Aktif
              </span>
            ) : order.status === 'rejected' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3.5 py-1.5 text-xs font-bold text-red-800 dark:bg-red-950 dark:text-red-300">
                <XCircle className="h-4 w-4" />
                Ditolak
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1.5 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                <Clock className="h-4 w-4" />
                Menunggu Pembayaran &amp; Konfirmasi
              </span>
            )}
          </div>

          {/* If Approved: Direct CTA to Exam */}
          {order.status === 'approved' ? (
            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center dark:border-emerald-800/70 dark:bg-emerald-950/30">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
              <h2 className="mt-3 text-lg font-extrabold text-emerald-950 dark:text-emerald-100">
                Pembayaran Dikonfirmasi! Paket Anda Sudah Aktif
              </h2>
              <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
                Anda sekarang dapat mengerjakan {order.isBundle ? 'seluruh paket dalam ' : ''}{order.packageName} berulang kali selama masa aktif.
              </p>
              <button
                type="button"
                onClick={() => router.push(order.isBundle ? '/paket-saya' : `/ujian/${order.packageId}`)}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                <Play className="h-4 w-4 fill-current" />
                Mulai Kerjakan Tryout Sekarang
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12">
              {/* Left: Order Summary */}
              <div className="space-y-4 md:col-span-6">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Kode Pesanan</span>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode()}
                        className="inline-flex items-center gap-1.5 font-mono font-bold text-blue-700 hover:underline dark:text-blue-400"
                      >
                        {order.orderCode}
                        <Copy className="h-3 w-3" />
                        {copied && <span className="text-[10px] text-emerald-600">Tersalin</span>}
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Akun Pembeli</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {session?.user?.email || order.userEmail}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Paket Soal</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {order.packageName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 dark:border-slate-700">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        Total Bayar
                      </span>
                      <span className="text-lg font-extrabold text-blue-700 dark:text-blue-400">
                        {formatRupiah(order.amount)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
                  <p className="font-bold text-blue-900 dark:text-blue-300">
                    Petunjuk Pembayaran:
                  </p>
                  <p className="mt-1">
                    {settings?.paymentInstructions ||
                      'Scan kode QRIS di samping sesuai nominal tagihan, lalu klik tombol Konfirmasi ke WhatsApp Admin di bawah ini.'}
                  </p>
                </div>

                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
                >
                  <MessageCircle className="h-5 w-5" />
                  Konfirmasi ke WhatsApp Admin
                </a>
                <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                  Setelah admin memverifikasi pembayaran, klik &ldquo;Cek Status Akses&rdquo; di
                  kanan atas atau muat ulang halaman.
                </p>
              </div>

              {/* Right: QRIS Card */}
              <div className="md:col-span-6">
                <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center dark:border-slate-700 dark:bg-slate-800/50">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    <QrCode className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                    QRIS Pembayaran
                  </div>
                  <p className="mb-4 text-xs font-semibold text-blue-700 dark:text-blue-300">
                    {settings?.qrisMerchantName || 'AyoCPNS Official Store'}
                  </p>

                  {settings?.qrisImageUrl ? (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
                      <img
                        src={settings.qrisImageUrl}
                        alt="QRIS Pembayaran AyoCPNS"
                        className="mx-auto max-h-64 w-auto object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex w-full max-w-[240px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white p-6 text-slate-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-400">
                      <QrCode className="h-24 w-24 text-slate-300 dark:text-slate-600" />
                      <p className="mt-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Gambar QRIS Belum Diunggah Admin
                      </p>
                      <p className="mt-1 text-[11px]">
                        Silakan unggah gambar QRIS melalui Panel Admin &rarr; Pengaturan QRIS &amp;
                        WA, atau langsung konfirmasi ke WhatsApp Admin.
                      </p>
                    </div>
                  )}

                  <p className="mt-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                    Nominal: {formatRupiah(order.amount)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
