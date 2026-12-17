'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Pencil, Plus, Save, Trash2, X } from 'lucide-react';

interface PackageOption { id: string; name: string; price: number }
interface BundleItem {
  id: string; name: string; description: string; packageIds: string[];
  packages: Array<{ id: string; name: string }>; price: number; originalPrice: number | null; isPublished: boolean;
}

const emptyForm = { name: '', description: '', packageIds: [] as string[], price: 0, originalPrice: '', isPublished: true };

export default function BundlesTab() {
  const [bundles, setBundles] = useState<BundleItem[]>([]);
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<BundleItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/bundles', { cache: 'no-store' });
      const data = await response.json();
      if (response.ok) { setBundles(data.bundles ?? []); setPackages(data.packages ?? []); }
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const beginCreate = () => { setEditing(null); setForm(emptyForm); setCreating(true); };
  const beginEdit = (bundle: BundleItem) => {
    setCreating(false); setEditing(bundle);
    setForm({ name: bundle.name, description: bundle.description, packageIds: bundle.packageIds, price: bundle.price, originalPrice: bundle.originalPrice ? String(bundle.originalPrice) : '', isPublished: bundle.isPublished });
  };
  const close = () => { setCreating(false); setEditing(null); };

  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true);
    try {
      const response = await fetch(editing ? `/api/admin/bundles/${editing.id}` : '/api/admin/bundles', {
        method: editing ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, price: Number(form.price), originalPrice: form.originalPrice ? Number(form.originalPrice) : null }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal menyimpan bundel.');
      close(); await load();
    } catch (error) { alert(error instanceof Error ? error.message : 'Gagal menyimpan bundel.'); }
    finally { setSaving(false); }
  };
  const remove = async (bundle: BundleItem) => {
    if (!confirm(`Hapus bundel "${bundle.name}"?`)) return;
    const response = await fetch(`/api/admin/bundles/${bundle.id}`, { method: 'DELETE' });
    if (response.ok) await load();
  };
  const togglePackage = (packageId: string) => setForm((current) => ({
    ...current,
    packageIds: current.packageIds.includes(packageId) ? current.packageIds.filter((id) => id !== packageId) : [...current.packageIds, packageId],
  }));

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Bundel Paket Tryout</h2><p className="text-xs text-slate-500 dark:text-slate-400">Gabungkan dua paket atau lebih menjadi satu penawaran; saat akses diberikan semua paket dalam bundel ikut aktif.</p></div>
        <button type="button" onClick={beginCreate} className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"><Plus className="h-4 w-4" />Buat Bundel</button>
      </div>
      {loading ? <div className="flex justify-center gap-2 py-10 text-xs text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Memuat bundel...</div> : bundles.length === 0 ? <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500 dark:bg-slate-800/50">Belum ada bundel.</p> : (
        <div className="grid gap-3 md:grid-cols-2">
          {bundles.map((bundle) => <article key={bundle.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-slate-900 dark:text-white">{bundle.name}</h3><p className="mt-1 text-xs text-slate-500">{bundle.description}</p></div><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${bundle.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{bundle.isPublished ? 'Tampil' : 'Draft'}</span></div>
            <div className="mt-3 flex flex-wrap gap-1.5">{bundle.packages.map((pkg) => <span key={pkg.id} className="rounded-md bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">{pkg.name}</span>)}</div>
            <p className="mt-3 text-sm font-bold text-blue-700 dark:text-blue-400">Rp {bundle.price.toLocaleString('id-ID')}{bundle.originalPrice ? <span className="ml-2 text-xs text-slate-400 line-through">Rp {bundle.originalPrice.toLocaleString('id-ID')}</span> : null}</p>
            <div className="mt-3 flex justify-end gap-2"><button type="button" onClick={() => beginEdit(bundle)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold dark:border-slate-700"><Pencil className="h-3 w-3" />Edit</button><button type="button" onClick={() => void remove(bundle)} className="rounded-lg border border-red-200 px-2.5 py-1.5 text-red-600"><Trash2 className="h-3.5 w-3.5" /></button></div>
          </article>)}
        </div>
      )}
      {(creating || editing) && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true"><form onSubmit={save} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between"><h3 className="font-bold">{editing ? 'Edit Bundel' : 'Buat Bundel'}</h3><button type="button" onClick={close}><X className="h-5 w-5" /></button></div>
        <div className="space-y-4 text-xs">
          <label className="block">Nama Bundel<input required value={form.name} onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 dark:border-slate-700 dark:bg-slate-800" /></label>
          <label className="block">Deskripsi<textarea value={form.description} onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 dark:border-slate-700 dark:bg-slate-800" /></label>
          <fieldset><legend className="mb-2 font-semibold">Pilih paket (minimal 2)</legend><div className="grid max-h-40 gap-2 overflow-y-auto rounded-lg border p-3 dark:border-slate-700">{packages.map((pkg) => <label key={pkg.id} className="flex items-center gap-2"><input type="checkbox" checked={form.packageIds.includes(pkg.id)} onChange={() => togglePackage(pkg.id)} />{pkg.name} <span className="ml-auto text-slate-400">Rp {pkg.price.toLocaleString('id-ID')}</span></label>)}</div></fieldset>
          <div className="grid grid-cols-2 gap-3"><label>Harga bundel<input type="number" min="0" required value={form.price} onChange={(e) => setForm((s) => ({ ...s, price: Number(e.target.value) }))} className="mt-1 w-full rounded-lg border px-3 py-2 dark:border-slate-700 dark:bg-slate-800" /></label><label>Harga sebelum diskon<input type="number" min="0" value={form.originalPrice} onChange={(e) => setForm((s) => ({ ...s, originalPrice: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 dark:border-slate-700 dark:bg-slate-800" /></label></div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.isPublished} onChange={(e) => setForm((s) => ({ ...s, isPublished: e.target.checked }))} />Tampilkan pada katalog</label>
        </div>
        <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={close} className="rounded-lg border px-4 py-2">Batal</button><button type="submit" disabled={saving || form.packageIds.length < 2} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 font-bold text-white disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Menyimpan...' : 'Simpan Bundel'}</button></div>
      </form></div>}
    </section>
  );
}
