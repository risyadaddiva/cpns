'use client';

import React, { useEffect, useState } from 'react';
import { Cloud, Loader2, QrCode, Save } from 'lucide-react';

export default function SettingsTab() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [envCloudinaryConfigured, setEnvCloudinaryConfigured] = useState(false);

  const [form, setForm] = useState({
    storeName: '',
    whatsappNumber: '',
    qrisMerchantName: '',
    qrisImageUrl: '',
    paymentInstructions: '',
    cloudinaryCloudName: '',
  });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/admin/settings', { cache: 'no-store' });
        const data = await res.json();
        if (res.ok && data.settings) {
          setEnvCloudinaryConfigured(Boolean(data.envCloudinaryConfigured));
          setForm({
            storeName: data.settings.storeName || '',
            whatsappNumber: data.settings.whatsappNumber || '',
            qrisMerchantName: data.settings.qrisMerchantName || '',
            qrisImageUrl: data.settings.qrisImageUrl || '',
            paymentInstructions: data.settings.paymentInstructions || '',
            cloudinaryCloudName: data.settings.cloudinaryCloudName || '',
          });
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      alert('Ukuran gambar QRIS maksimal 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((s) => ({ ...s, qrisImageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan pengaturan.');
      if (data.settings) {
        setForm((s) => ({
          ...s,
          whatsappNumber: data.settings.whatsappNumber,
        }));
      }
      setSavedNotice('Pengaturan QRIS, WhatsApp Admin, dan Cloudinary berhasil disimpan!');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        <Loader2 className="h-4 w-4 animate-spin" />
        Memuat pengaturan...
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Pengaturan QRIS, WhatsApp Admin &amp; Cloudinary
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Atur gambar QRIS, nomor WhatsApp konfirmasi, serta Cloud Name Cloudinary untuk upload
          gambar soal &amp; pilihan jawaban.
        </p>
      </div>

      {savedNotice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          {savedNotice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="space-y-4 text-xs md:col-span-7">
          <div>
            <label className="mb-1 block font-semibold">Nama Toko / Platform</label>
            <input
              type="text"
              required
              value={form.storeName}
              onChange={(e) => setForm((s) => ({ ...s, storeName: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold">
              Nomor WhatsApp Admin (diawali 62, contoh: 6281234567890)
            </label>
            <input
              type="text"
              required
              value={form.whatsappNumber}
              onChange={(e) => setForm((s) => ({ ...s, whatsappNumber: e.target.value }))}
              placeholder="6281234567890"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold">Nama Merchant QRIS</label>
            <input
              type="text"
              required
              value={form.qrisMerchantName}
              onChange={(e) => setForm((s) => ({ ...s, qrisMerchantName: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold">
              Upload Gambar QRIS (PNG/JPG, maks 1.5 MB) atau Tempel URL Gambar
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageFileChange}
              className="mb-2 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="text"
              value={form.qrisImageUrl}
              onChange={(e) => setForm((s) => ({ ...s, qrisImageUrl: e.target.value }))}
              placeholder="https://... atau otomatis terisi setelah upload file gambar"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold">Instruksi Pembayaran</label>
            <textarea
              rows={3}
              value={form.paymentInstructions}
              onChange={(e) => setForm((s) => ({ ...s, paymentInstructions: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 dark:border-blue-900/60 dark:bg-blue-950/30">
            <div className="mb-1.5 flex items-center gap-1.5 font-bold text-blue-900 dark:text-blue-300">
              <Cloud className="h-4 w-4" />
              <span>Cloudinary Cloud Name (Upload Gambar Soal &amp; Opsi)</span>
            </div>
            <input
              type="text"
              value={form.cloudinaryCloudName}
              onChange={(e) => setForm((s) => ({ ...s, cloudinaryCloudName: e.target.value }))}
              placeholder={
                envCloudinaryConfigured
                  ? 'Sudah dikonfigurasi di .env.local (isi di sini jika ingin override)'
                  : 'Contoh: dxyz123abc (lihat di Dashboard Cloudinary Anda)'
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono dark:border-slate-700 dark:bg-slate-800"
            />
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
              API Key &amp; API Secret Cloudinary sudah tersambung di server. Isi Cloud Name di
              sini (atau pada <code className="font-mono">CLOUDINARY_CLOUD_NAME</code> di{' '}
              <code className="font-mono">.env.local</code>) agar upload gambar soal &amp; opsi
              aktif.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>

        {/* Live QRIS Preview */}
        <div className="md:col-span-5">
          <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center dark:border-slate-700 dark:bg-slate-800/50">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Preview Tampilan QRIS Checkout
            </span>
            <p className="mt-1 text-xs font-semibold text-blue-700 dark:text-blue-400">
              {form.qrisMerchantName || 'Merchant QRIS'}
            </p>
            {form.qrisImageUrl ? (
              <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white p-2">
                <img
                  src={form.qrisImageUrl}
                  alt="Preview QRIS"
                  className="mx-auto max-h-64 w-auto object-contain"
                />
              </div>
            ) : (
              <div className="mt-4 flex h-48 w-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white text-slate-400 dark:border-slate-600 dark:bg-slate-900">
                <QrCode className="h-16 w-16" />
                <span className="mt-2 text-[11px]">Belum ada gambar QRIS</span>
              </div>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}
