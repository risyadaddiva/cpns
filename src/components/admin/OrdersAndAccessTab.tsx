'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  RefreshCw,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';

interface AdminOrderItem {
  id: string;
  orderCode: string;
  userEmail: string;
  userName: string;
  packageId: string;
  packageName: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  approvedBy: string;
  createdAt: string;
}

interface AccessRecord {
  id: string;
  userEmail: string;
  packageId: string;
  packageName: string;
  status: string;
  grantedBy: string;
  grantedAt: string;
  expiresAt: string;
  isExpired: boolean;
}

interface RegisteredUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface SimplePackage {
  id: string;
  name: string;
  price: number;
}

export default function OrdersAndAccessTab() {
  const [orders, setOrders] = useState<AdminOrderItem[]>([]);
  const [accessList, setAccessList] = useState<AccessRecord[]>([]);
  const [users, setUsers] = useState<RegisteredUser[]>([]);
  const [packages, setPackages] = useState<SimplePackage[]>([]);

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'pending' | 'approved' | 'rejected'>(
    'ALL'
  );
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  // Manual grant access form
  const [grantEmail, setGrantEmail] = useState('');
  const [grantPackageId, setGrantPackageId] = useState('');
  const [granting, setGranting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, accRes] = await Promise.all([
        fetch('/api/admin/orders', { cache: 'no-store' }),
        fetch('/api/admin/access', { cache: 'no-store' }),
      ]);
      const ordData = await ordRes.json();
      const accData = await accRes.json();

      if (ordRes.ok) setOrders(ordData.orders || []);
      if (accRes.ok) {
        setAccessList(accData.accessList || []);
        setUsers(accData.users || []);
        const pkgs: SimplePackage[] = accData.packages || [];
        setPackages(pkgs);
        if (!grantPackageId && pkgs.length > 0) {
          setGrantPackageId(pkgs[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [grantPackageId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleOrderAction = async (orderId: string, action: 'approve' | 'reject') => {
    setBusyOrderId(orderId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses pesanan.');
      setFeedback(
        action === 'approve'
          ? 'Pesanan disetujui dan akses paket soal berhasil diaktifkan untuk user!'
          : 'Pesanan ditandai ditolak.'
      );
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal memproses pesanan.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleGrantAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantEmail.trim() || !grantPackageId) return;
    setGranting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail: grantEmail.trim(),
          packageId: grantPackageId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memberikan akses.');
      setFeedback(`Akses paket berhasil diberikan ke ${grantEmail.trim()}.`);
      setGrantEmail('');
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal memberikan akses.');
    } finally {
      setGranting(false);
    }
  };

  const handleRevokeAccess = async (accessId: string) => {
    if (!confirm('Cabut akses paket soal untuk user ini?')) return;
    try {
      const res = await fetch(`/api/admin/access?id=${accessId}`, { method: 'DELETE' });
      if (res.ok) {
        await loadData();
      }
    } catch {
      alert('Gagal mencabut akses.');
    }
  };

  const filteredOrders = orders.filter(
    (o) => statusFilter === 'ALL' || o.status === statusFilter
  );

  return (
    <div className="space-y-8">
      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      {/* Section 1: Incoming Checkout Orders */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Daftar Checkout &amp; Konfirmasi Pembayaran
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Klik <strong>Berikan Akses</strong> setelah user mengirim bukti bayar QRIS ke
              WhatsApp Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'pending', 'approved', 'rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  statusFilter === st
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {st === 'ALL'
                  ? `Semua (${orders.length})`
                  : st === 'pending'
                    ? `Pending (${orders.filter((o) => o.status === 'pending').length})`
                    : st === 'approved'
                      ? 'Disetujui'
                      : 'Ditolak'}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void loadData()}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              title="Muat ulang"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Memuat data pesanan...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40">
            Belum ada pesanan pada filter ini.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Kode / Tanggal</th>
                  <th className="px-3.5 py-2.5 font-semibold">Pembeli (Google)</th>
                  <th className="px-3.5 py-2.5 font-semibold">Paket</th>
                  <th className="px-3.5 py-2.5 font-semibold">Nominal</th>
                  <th className="px-3.5 py-2.5 font-semibold">Status</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Aksi Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="px-3.5 py-3">
                      <span className="block font-mono font-bold text-slate-900 dark:text-white">
                        {ord.orderCode}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(ord.createdAt).toLocaleString('id-ID')}
                      </span>
                    </td>
                    <td className="px-3.5 py-3">
                      <span className="block font-semibold text-slate-900 dark:text-white">
                        {ord.userName}
                      </span>
                      <span className="text-[11px] text-slate-500">{ord.userEmail}</span>
                    </td>
                    <td className="px-3.5 py-3 font-semibold text-blue-700 dark:text-blue-400">
                      {ord.packageName}
                    </td>
                    <td className="px-3.5 py-3 font-semibold">
                      Rp {ord.amount.toLocaleString('id-ID')}
                    </td>
                    <td className="px-3.5 py-3">
                      {ord.status === 'approved' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Aktif
                        </span>
                      ) : ord.status === 'rejected' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-800 dark:bg-red-950 dark:text-red-300">
                          <XCircle className="h-3 w-3" />
                          Ditolak
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          <Clock className="h-3 w-3" />
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-3 text-right">
                      {ord.status === 'pending' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyOrderId === ord.id}
                            onClick={() => void handleOrderAction(ord.id, 'approve')}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {busyOrderId === ord.id ? '...' : 'Berikan Akses'}
                          </button>
                          <button
                            type="button"
                            disabled={busyOrderId === ord.id}
                            onClick={() => void handleOrderAction(ord.id, 'reject')}
                            className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
                          >
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          Oleh {ord.approvedBy || 'Admin'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 2: Direct Grant Access & Active Access List */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <UserPlus className="h-5 w-5 text-blue-700 dark:text-blue-400" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Pemberian Akses Manual ke User
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Berikan akses paket soal secara langsung berdasarkan email Google user.
            </p>
          </div>
        </div>

        <form onSubmit={handleGrantAccess} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Email Google User
            </label>
            <input
              type="email"
              required
              list="registered-users-datalist"
              value={grantEmail}
              onChange={(e) => setGrantEmail(e.target.value)}
              placeholder="nama@gmail.com"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <datalist id="registered-users-datalist">
              {users.map((u) => (
                <option key={u.id} value={u.email}>
                  {u.name}
                </option>
              ))}
            </datalist>
          </div>

          <div className="sm:col-span-4">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Pilih Paket Soal
            </label>
            <select
              value={grantPackageId}
              onChange={(e) => setGrantPackageId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Rp {p.price.toLocaleString('id-ID')})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end sm:col-span-3">
            <button
              type="submit"
              disabled={granting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4" />
              {granting ? 'Memproses...' : 'Berikan Akses'}
            </button>
          </div>
        </form>

        {/* Active Access Table */}
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Email User</th>
                <th className="px-3.5 py-2.5 font-semibold">Paket Soal</th>
                <th className="px-3.5 py-2.5 font-semibold">Diaktifkan Oleh</th>
                <th className="px-3.5 py-2.5 font-semibold">Masa Aktif</th>
                <th className="px-3.5 py-2.5 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {accessList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    Belum ada akses paket yang diberikan ke user.
                  </td>
                </tr>
              ) : (
                accessList.map((acc) => (
                  <tr key={acc.id}>
                    <td className="px-3.5 py-2.5 font-semibold text-slate-900 dark:text-white">
                      {acc.userEmail}
                    </td>
                    <td className="px-3.5 py-2.5 font-semibold text-blue-700 dark:text-blue-400">
                      {acc.packageName}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-500">{acc.grantedBy}</td>
                      <td className="px-3.5 py-2.5 text-slate-500">
                      {new Date(acc.grantedAt).toLocaleDateString('id-ID')} – {new Date(acc.expiresAt).toLocaleDateString('id-ID')}
                      {acc.isExpired && <span className="ml-2 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">Kedaluwarsa</span>}
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleRevokeAccess(acc.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
                      >
                        <Trash2 className="h-3 w-3" />
                        Cabut
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
