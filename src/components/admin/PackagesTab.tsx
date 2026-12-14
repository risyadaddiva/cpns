'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Loader2, Plus, Save, Trash2, X } from 'lucide-react';

interface AdminPackage {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice: number | null;
  durationMinutes: number;
  isPublished: boolean;
  sortOrder: number;
  counts: { TWK: number; TIU: number; TKP: number; total: number };
  activeUsersCount: number;
}

export default function PackagesTab() {
  const [packages, setPackages] = useState<AdminPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPkg, setEditingPkg] = useState<AdminPackage | null>(null);
  const [creating, setCreating] = useState(false);

  const [formState, setFormState] = useState({
    name: '',
    description: '',
    price: 25000,
    originalPrice: '',
    durationMinutes: 100,
    isPublished: true,
  });
  const [saving, setSaving] = useState(false);

  const loadPackages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/packages', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) setPackages(data.packages || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPackages();
  }, [loadPackages]);

  const openCreateModal = () => {
    setEditingPkg(null);
    setFormState({
      name: `Paket ${packages.length + 1}`,
      description: 'Simulasi Tryout SKD CPNS (TWK, TIU, TKP) lengkap dengan pembahasan.',
      price: 25000,
      originalPrice: '',
      durationMinutes: 100,
      isPublished: true,
    });
    setCreating(true);
  };

  const openEditModal = (pkg: AdminPackage) => {
    setCreating(false);
    setEditingPkg(pkg);
    setFormState({
      name: pkg.name,
      description: pkg.description,
      price: pkg.price,
      originalPrice: pkg.originalPrice ? String(pkg.originalPrice) : '',
      durationMinutes: pkg.durationMinutes,
      isPublished: pkg.isPublished,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: formState.name,
        description: formState.description,
        price: Number(formState.price),
        originalPrice: formState.originalPrice ? Number(formState.originalPrice) : null,
        durationMinutes: Number(formState.durationMinutes),
        isPublished: formState.isPublished,
      };

      const url = editingPkg
        ? `/api/admin/packages/${editingPkg.id}`
        : '/api/admin/packages';
      const method = editingPkg ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan paket.');

      setEditingPkg(null);
      setCreating(false);
      await loadPackages();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menyimpan paket.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pkg: AdminPackage) => {
    if (
      !confirm(
        `Hapus "${pkg.name}" beserta seluruh ${pkg.counts.total} soal di dalamnya? Aksi ini permanen.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/packages/${pkg.id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadPackages();
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Kelola Paket Tryout &amp; Harga Jual
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Atur harga, durasi pengerjaan, deskripsi, serta status publikasi paket di halaman
            depan.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          Tambah Paket Baru
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat paket...
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Nama Paket</th>
                <th className="px-3.5 py-2.5 font-semibold">Harga</th>
                <th className="px-3.5 py-2.5 font-semibold">Komposisi Soal</th>
                <th className="px-3.5 py-2.5 font-semibold">Durasi</th>
                <th className="px-3.5 py-2.5 font-semibold">User Aktif</th>
                <th className="px-3.5 py-2.5 font-semibold">Status</th>
                <th className="px-3.5 py-2.5 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {packages.map((pkg) => (
                <tr key={pkg.id}>
                  <td className="px-3.5 py-3">
                    <span className="block font-bold text-slate-900 dark:text-white">
                      {pkg.name}
                    </span>
                    <span className="line-clamp-1 max-w-xs text-[11px] text-slate-500">
                      {pkg.description}
                    </span>
                  </td>
                  <td className="px-3.5 py-3">
                    <span className="font-bold text-blue-700 dark:text-blue-400">
                      Rp {pkg.price.toLocaleString('id-ID')}
                    </span>
                    {pkg.originalPrice && (
                      <span className="block text-[10px] text-slate-400 line-through">
                        Rp {pkg.originalPrice.toLocaleString('id-ID')}
                      </span>
                    )}
                  </td>
                  <td className="px-3.5 py-3 text-slate-600 dark:text-slate-300">
                    {pkg.counts.total} ({pkg.counts.TWK}/{pkg.counts.TIU}/{pkg.counts.TKP})
                  </td>
                  <td className="px-3.5 py-3">{pkg.durationMinutes} mnt</td>
                  <td className="px-3.5 py-3 font-semibold">{pkg.activeUsersCount}</td>
                  <td className="px-3.5 py-3">
                    {pkg.isPublished ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        Tampil
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-400">
                        Draft
                      </span>
                    )}
                  </td>
                  <td className="px-3.5 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(pkg)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Edit2 className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(pkg)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Modal */}
      {(creating || editingPkg) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingPkg ? `Edit ${editingPkg.name}` : 'Tambah Paket Tryout Baru'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditingPkg(null);
                }}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-semibold">Nama Paket</label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-semibold">Harga Jual (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formState.price}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, price: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Harga Coret (Opsional)</label>
                  <input
                    type="number"
                    min={0}
                    value={formState.originalPrice}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, originalPrice: e.target.value }))
                    }
                    placeholder="50000"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Durasi (Menit)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formState.durationMinutes}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, durationMinutes: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold">Deskripsi Paket</label>
                <textarea
                  rows={3}
                  value={formState.description}
                  onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={formState.isPublished}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, isPublished: e.target.checked }))
                  }
                  className="h-4 w-4 rounded"
                />
                <span>Tampilkan paket di halaman katalog depan</span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditingPkg(null);
                }}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold dark:border-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2 text-xs font-bold text-white hover:bg-blue-800"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Menyimpan...' : 'Simpan Paket'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
