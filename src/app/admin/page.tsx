'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { signIn, useSession } from 'next-auth/react';
import {
  FileSpreadsheet,
  KeyRound,
  Layers,
  Loader2,
  LogIn,
  QrCode,
  Shield,
  ShieldAlert,
  ShoppingBag,
  PackageOpen,
} from 'lucide-react';
import Navbar from '@/components/common/Navbar';
import OrdersAndAccessTab from '@/components/admin/OrdersAndAccessTab';
import PackagesTab from '@/components/admin/PackagesTab';
import QuestionsTab from '@/components/admin/QuestionsTab';
import SettingsTab from '@/components/admin/SettingsTab';
import BundlesTab from '@/components/admin/BundlesTab';

type AdminTab = 'orders' | 'packages' | 'bundles' | 'questions' | 'settings';

export default function AdminDashboardPage() {
  const { data: session, status: authStatus, update: updateSession } = useSession();
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');

  const [hasAdmin, setHasAdmin] = useState<boolean | null>(null);
  const [setupKey, setSetupKey] = useState('');
  const [activating, setActivating] = useState(false);
  const [activateMsg, setActivateMsg] = useState<string | null>(null);

  const isAdmin = session?.user?.role === 'admin';

  useEffect(() => {
    if (authStatus === 'authenticated' && !isAdmin) {
      fetch('/api/admin/bootstrap', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => setHasAdmin(Boolean(d.hasAdmin)))
        .catch(() => setHasAdmin(true));
    }
  }, [authStatus, isAdmin]);

  const handleClaimFirstAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setActivating(true);
    setActivateMsg(null);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ setupKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActivateMsg(data.error || 'Gagal mengaktifkan admin.');
        return;
      }
      await updateSession();
      window.location.reload();
    } catch {
      setActivateMsg('Terjadi kesalahan saat aktivasi admin.');
    } finally {
      setActivating(false);
    }
  };

  if (authStatus === 'loading') {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navbar currentStep="admin" />
        <div className="flex flex-1 items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          <span>Memeriksa sesi admin...</span>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navbar currentStep="admin" />
        <main className="mx-auto flex max-w-md flex-1 flex-col justify-center px-4 py-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-soft dark:border-slate-800 dark:bg-slate-900">
            <Shield className="mx-auto h-10 w-10 text-blue-700" />
            <h1 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
              Panel Admin AyoCPNS
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Silakan login dengan akun Google Admin untuk mengakses dashboard pengelolaan.
            </p>
            <button
              type="button"
              onClick={() => void signIn('google', { callbackUrl: '/admin' })}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800"
            >
              <LogIn className="h-4 w-4" />
              Login Google
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navbar currentStep="admin" />
        <main className="mx-auto flex max-w-md flex-1 flex-col justify-center px-4 py-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
            {hasAdmin === false ? (
              <>
                <div className="flex items-center gap-2.5 text-blue-700 dark:text-blue-400">
                  <KeyRound className="h-6 w-6" />
                  <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                    Aktivasi Admin Pertama
                  </h1>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Belum ada akun Admin terdaftar di database. Masukkan{' '}
                  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono dark:bg-slate-800">
                    ADMIN_SETUP_KEY
                  </code>{' '}
                  untuk menjadikan akun Google <strong>{session.user.email}</strong> sebagai Admin.
                </p>
                <form onSubmit={handleClaimFirstAdmin} className="mt-4 space-y-3">
                  <input
                    type="password"
                    required
                    value={setupKey}
                    onChange={(e) => setSetupKey(e.target.value)}
                    placeholder="Masukkan kode aktivasi admin..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  {activateMsg && (
                    <p className="text-xs font-semibold text-red-600">{activateMsg}</p>
                  )}
                  <button
                    type="submit"
                    disabled={activating}
                    className="w-full rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
                  >
                    {activating ? 'Mengaktifkan...' : 'Aktifkan Sebagai Admin'}
                  </button>
                </form>
              </>
            ) : (
              <div className="text-center">
                <ShieldAlert className="mx-auto h-10 w-10 text-red-600" />
                <h1 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                  Akses Ditolak
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  Akun <strong>{session.user.email}</strong> tidak memiliki hak akses Admin.
                </p>
                <Link
                  href="/"
                  className="mt-5 inline-flex rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white"
                >
                  Kembali ke Katalog
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  const tabs: Array<{ key: AdminTab; label: string; icon: React.ReactNode }> = [
    { key: 'orders', label: 'Pesanan & Akses User', icon: <ShoppingBag className="h-4 w-4" /> },
    { key: 'packages', label: 'Paket & Harga', icon: <Layers className="h-4 w-4" /> },
    { key: 'bundles', label: 'Bundel Paket', icon: <PackageOpen className="h-4 w-4" /> },
    {
      key: 'questions',
      label: 'Bank Soal & Import Excel',
      icon: <FileSpreadsheet className="h-4 w-4" />,
    },
    { key: 'settings', label: 'QRIS & WhatsApp Admin', icon: <QrCode className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar currentStep="admin" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Administrator Dashboard
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Kelola Paket, Bank Soal &amp; Akses Pembeli
            </h1>
          </div>
          <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
            Admin: {session.user.email}
          </span>
        </div>

        {/* Tab Bar */}
        <div className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
                activeTab === tab.key
                  ? 'bg-blue-700 text-white shadow-xs dark:bg-blue-600'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Active Tab Content */}
        {activeTab === 'orders' && <OrdersAndAccessTab />}
        {activeTab === 'packages' && <PackagesTab />}
        {activeTab === 'bundles' && <BundlesTab />}
        {activeTab === 'questions' && <QuestionsTab />}
        {activeTab === 'settings' && <SettingsTab />}
      </main>
    </div>
  );
}
