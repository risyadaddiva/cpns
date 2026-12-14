'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Edit2,
  FileSpreadsheet,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { OPTION_LETTERS, OptionLetter, QuestionCategory } from '@/types/exam';

interface SimplePkg {
  id: string;
  name: string;
}

interface AdminQuestion {
  id: string;
  packageId: string;
  nomor: number;
  kategori: QuestionCategory;
  soal: string;
  soal_image?: string;
  opsi_A: string;
  opsi_B: string;
  opsi_C: string;
  opsi_D: string;
  opsi_E: string;
  gambar_A?: string;
  gambar_B?: string;
  gambar_C?: string;
  gambar_D?: string;
  gambar_E?: string;
  kunci_jawaban: string;
  skor_A: number;
  skor_B: number;
  skor_C: number;
  skor_D: number;
  skor_E: number;
  penjelasan: string;
  status_validasi_tkp: string;
}

export default function QuestionsTab() {
  const [packages, setPackages] = useState<SimplePkg[]>([]);
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterPkgId, setFilterPkgId] = useState<string>('');
  const [filterCat, setFilterCat] = useState<string>('ALL');
  const [searchText, setSearchText] = useState('');

  // Excel / CSV upload state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTargetPkgId, setUploadTargetPkgId] = useState<string>('');
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [importResult, setImportResult] = useState<{
    message: string;
    errors?: string[];
  } | null>(null);

  // Manual Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQ, setEditingQ] = useState<AdminQuestion | null>(null);
  const [savingQ, setSavingQ] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  const [qForm, setQForm] = useState({
    packageId: '',
    nomor: 1,
    kategori: 'TWK' as QuestionCategory,
    soal: '',
    soal_image: '',
    opsi_A: '',
    opsi_B: '',
    opsi_C: '',
    opsi_D: '',
    opsi_E: '',
    gambar_A: '',
    gambar_B: '',
    gambar_C: '',
    gambar_D: '',
    gambar_E: '',
    kunci_jawaban: 'A' as OptionLetter,
    skor_A: 5,
    skor_B: 4,
    skor_C: 3,
    skor_D: 2,
    skor_E: 1,
    penjelasan: '',
  });

  const loadPackages = useCallback(async () => {
    const res = await fetch('/api/admin/packages', { cache: 'no-store' });
    const data = await res.json();
    if (res.ok) {
      const list: SimplePkg[] = data.packages || [];
      setPackages(list);
      if (!filterPkgId && list.length > 0) {
        setFilterPkgId(list[0].id);
      }
      if (!uploadTargetPkgId && list.length > 0) {
        setUploadTargetPkgId(list[0].id);
      }
    }
  }, [filterPkgId, uploadTargetPkgId]);

  const loadQuestions = useCallback(async () => {
    if (!filterPkgId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('packageId', filterPkgId);
      if (filterCat !== 'ALL') params.set('kategori', filterCat);
      if (searchText.trim()) params.set('q', searchText.trim());

      const res = await fetch(`/api/admin/questions?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok) setQuestions(data.questions || []);
    } finally {
      setLoading(false);
    }
  }, [filterPkgId, filterCat, searchText]);

  useEffect(() => {
    void loadPackages();
  }, [loadPackages]);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const handleUploadExcel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      alert('Pilih file Excel (.xlsx/.xls) atau CSV terlebih dahulu.');
      return;
    }
    setUploading(true);
    setImportResult(null);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('targetPackageId', uploadTargetPkgId || 'BY_COLUMN');
      fd.append('replaceExisting', String(replaceExisting));

      const res = await fetch('/api/admin/questions/import', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setImportResult({
          message: `Gagal impor: ${data.error || 'Terjadi kesalahan'}`,
          errors: data.rowErrors,
        });
        return;
      }

      setImportResult({
        message: `Berhasil mengimpor ${data.insertedCount} soal ke database!`,
        errors: data.rowErrors,
      });
      setUploadFile(null);
      await loadPackages();
      await loadQuestions();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengunggah file.');
    } finally {
      setUploading(false);
    }
  };

  const handleCloudinaryUpload = async (
    field: 'soal_image' | 'gambar_A' | 'gambar_B' | 'gambar_C' | 'gambar_D' | 'gambar_E',
    file: File | null
  ) => {
    if (!file) return;
    setUploadingField(field);
    setUploadErr(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'ayocpns/soal');

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengunggah gambar ke Cloudinary.');
      }
      setQForm((s) => ({ ...s, [field]: data.url }));
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : 'Gagal mengunggah gambar.');
    } finally {
      setUploadingField(null);
    }
  };

  const openAddModal = () => {
    setEditingQ(null);
    setUploadErr(null);
    const nextNo =
      questions.length > 0 ? Math.max(...questions.map((x) => x.nomor)) + 1 : 1;
    setQForm({
      packageId: filterPkgId || packages[0]?.id || '',
      nomor: nextNo,
      kategori: filterCat === 'TIU' || filterCat === 'TKP' ? filterCat : 'TWK',
      soal: '',
      soal_image: '',
      opsi_A: '',
      opsi_B: '',
      opsi_C: '',
      opsi_D: '',
      opsi_E: '',
      gambar_A: '',
      gambar_B: '',
      gambar_C: '',
      gambar_D: '',
      gambar_E: '',
      kunci_jawaban: 'A',
      skor_A: 5,
      skor_B: 4,
      skor_C: 3,
      skor_D: 2,
      skor_E: 1,
      penjelasan: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (q: AdminQuestion) => {
    setEditingQ(q);
    setUploadErr(null);
    setQForm({
      packageId: q.packageId,
      nomor: q.nomor,
      kategori: q.kategori,
      soal: q.soal,
      soal_image: q.soal_image || '',
      opsi_A: q.opsi_A,
      opsi_B: q.opsi_B,
      opsi_C: q.opsi_C,
      opsi_D: q.opsi_D,
      opsi_E: q.opsi_E,
      gambar_A: q.gambar_A || '',
      gambar_B: q.gambar_B || '',
      gambar_C: q.gambar_C || '',
      gambar_D: q.gambar_D || '',
      gambar_E: q.gambar_E || '',
      kunci_jawaban: (OPTION_LETTERS.includes(q.kunci_jawaban as OptionLetter)
        ? q.kunci_jawaban
        : 'A') as OptionLetter,
      skor_A: q.skor_A,
      skor_B: q.skor_B,
      skor_C: q.skor_C,
      skor_D: q.skor_D,
      skor_E: q.skor_E,
      penjelasan: q.penjelasan,
    });
    setModalOpen(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingQ(true);
    try {
      const url = editingQ
        ? `/api/admin/questions/${editingQ.id}`
        : '/api/admin/questions';
      const method = editingQ ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(qForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan soal.');

      setModalOpen(false);
      await loadQuestions();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menyimpan soal.');
    } finally {
      setSavingQ(false);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm('Hapus soal ini?')) return;
    const res = await fetch(`/api/admin/questions/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadQuestions();
    }
  };

  return (
    <div className="space-y-6">
      {/* Excel / CSV Upload Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Import Soal via Excel (.xlsx / .xls) atau CSV
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Format kolom sesuai <code className="font-mono">Paket_Soal_1.xlsx</code>:{' '}
                <code className="font-mono">
                  no, kategori, Soal, Pilihan_A..Pilihan_E, POIN A..POIN E, penjelasan
                </code>{' '}
                (opsional: <code className="font-mono">gambar_soal, gambar_A..gambar_E</code>).
              </p>
            </div>
          </div>

          <a
            href="/api/admin/questions/template"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
          >
            <Download className="h-4 w-4" />
            Download Template Excel (.xlsx)
          </a>
        </div>

        <form onSubmit={handleUploadExcel} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label className="mb-1 block text-xs font-semibold">Pilih File Excel / CSV</label>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="mb-1 block text-xs font-semibold">Target Paket Soal</label>
            <select
              value={uploadTargetPkgId}
              onChange={(e) => setUploadTargetPkgId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              {packages.map((p) => (
                <option key={p.id} value={p.id}>
                  Masukkan ke: {p.name}
                </option>
              ))}
              <option value="BY_COLUMN">Sesuai Kolom &quot;paket&quot; di File (jika ada)</option>
            </select>
          </div>

          <div className="flex items-end sm:col-span-3">
            <button
              type="submit"
              disabled={uploading || !uploadFile}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {uploading ? 'Mengimpor...' : 'Upload & Impor'}
            </button>
          </div>

          <div className="sm:col-span-12">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={replaceExisting}
                onChange={(e) => setReplaceExisting(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              <span>Hapus dan ganti seluruh soal lama pada paket tujuan saat impor</span>
            </label>
          </div>
        </form>

        {importResult && (
          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
            <p className="font-bold">{importResult.message}</p>
            {importResult.errors && importResult.errors.length > 0 && (
              <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-amber-800 dark:text-amber-300">
                {importResult.errors.slice(0, 10).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Bank Soal Table & Manual Input */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Bank Soal ({questions.length} soal ditampilkan)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tambah soal secara manual (bisa unggah gambar soal &amp; opsi via Cloudinary) atau
              edit/hapus butir soal.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" />
            Input Soal Manual
          </button>
        </div>

        {/* Filters */}
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <select
              value={filterPkgId}
              onChange={(e) => setFilterPkgId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="ALL">Semua Kategori</option>
              <option value="TWK">TWK</option>
              <option value="TIU">TIU</option>
              <option value="TKP">TKP</option>
            </select>
          </div>

          <div className="relative sm:col-span-5">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Cari teks pertanyaan..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Memuat soal...
          </div>
        ) : (
          <div className="max-h-[520px] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">No</th>
                  <th className="px-3 py-2.5 font-semibold">Kat</th>
                  <th className="px-3 py-2.5 font-semibold">Pertanyaan</th>
                  <th className="px-3 py-2.5 font-semibold">Kunci / Poin</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {questions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      Belum ada soal pada filter ini.
                    </td>
                  </tr>
                ) : (
                  questions.map((q) => {
                    const hasAnyImg = Boolean(
                      q.soal_image ||
                        q.gambar_A ||
                        q.gambar_B ||
                        q.gambar_C ||
                        q.gambar_D ||
                        q.gambar_E
                    );
                    return (
                      <tr key={q.id}>
                        <td className="px-3 py-2.5 font-mono font-bold">#{q.nomor}</td>
                        <td className="px-3 py-2.5">
                          <span className="rounded bg-blue-50 px-2 py-0.5 font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                            {q.kategori}
                          </span>
                        </td>
                        <td className="max-w-md px-3 py-2.5">
                          <p className="line-clamp-2 text-slate-800 dark:text-slate-200">
                            {q.soal || '(Soal berbasis gambar)'}
                          </p>
                          {hasAnyImg && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                              <ImageIcon className="h-3 w-3" />
                              Mengandung Gambar
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px]">
                          {q.kategori === 'TKP' ? (
                            <span>
                              {q.skor_A}/{q.skor_B}/{q.skor_C}/{q.skor_D}/{q.skor_E}{' '}
                              <span
                                className={
                                  q.status_validasi_tkp === 'valid'
                                    ? 'text-emerald-600'
                                    : 'text-amber-600'
                                }
                              >
                                ({q.status_validasi_tkp})
                              </span>
                            </span>
                          ) : (
                            <span className="font-bold text-emerald-700 dark:text-emerald-400">
                              Kunci: {q.kunci_jawaban} (5 pt)
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => openEditModal(q)}
                            className="mr-1.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 font-semibold hover:bg-slate-50 dark:border-slate-700"
                          >
                            <Edit2 className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteQuestion(q.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Manual Add / Edit Question Modal with Cloudinary Image Uploads */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveQuestion}
            className="cbt-scrollbar max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingQ ? `Edit Soal #${editingQ.nomor}` : 'Input Soal Manual'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {uploadErr && (
              <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {uploadErr}
              </div>
            )}

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-semibold">Paket</label>
                  <select
                    disabled={Boolean(editingQ)}
                    value={qForm.packageId}
                    onChange={(e) => setQForm((s) => ({ ...s, packageId: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  >
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Kategori</label>
                  <select
                    value={qForm.kategori}
                    onChange={(e) =>
                      setQForm((s) => ({ ...s, kategori: e.target.value as QuestionCategory }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="TWK">TWK</option>
                    <option value="TIU">TIU</option>
                    <option value="TKP">TKP</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Nomor Soal</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={qForm.nomor}
                    onChange={(e) => setQForm((s) => ({ ...s, nomor: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              {/* Question Text + Question Image Upload */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="font-semibold">Pertanyaan Soal</label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    {uploadingField === 'soal_image' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImageIcon className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {uploadingField === 'soal_image'
                        ? 'Mengunggah...'
                        : 'Upload Gambar Soal (Cloudinary)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleCloudinaryUpload('soal_image', e.target.files?.[0] || null)
                      }
                    />
                  </label>
                </div>

                <textarea
                  rows={3}
                  value={qForm.soal}
                  onChange={(e) => setQForm((s) => ({ ...s, soal: e.target.value }))}
                  placeholder="Tulis teks soal di sini (opsional jika menggunakan gambar soal)..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />

                {qForm.soal_image && (
                  <div className="mt-2.5 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
                    <img
                      src={qForm.soal_image}
                      alt="Preview Gambar Soal"
                      className="max-h-32 w-auto rounded-lg object-contain"
                    />
                    <div className="flex flex-1 flex-col gap-1">
                      <span className="truncate text-[11px] text-slate-500">
                        {qForm.soal_image}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQForm((s) => ({ ...s, soal_image: '' }))}
                        className="self-start rounded-lg bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:bg-red-950/60 dark:text-red-300"
                      >
                        Hapus Gambar Soal
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Options A-E + Per-Option Image Upload */}
              <div className="space-y-2.5">
                <p className="font-semibold text-slate-700 dark:text-slate-200">
                  Pilihan Jawaban (Teks dan/atau Gambar)
                </p>
                {OPTION_LETTERS.map((letter) => {
                  const opsiKey = `opsi_${letter}` as keyof typeof qForm;
                  const imgKey = `gambar_${letter}` as
                    | 'gambar_A'
                    | 'gambar_B'
                    | 'gambar_C'
                    | 'gambar_D'
                    | 'gambar_E';
                  const skorKey = `skor_${letter}` as keyof typeof qForm;
                  const currentImg = qForm[imgKey];

                  return (
                    <div
                      key={letter}
                      className="rounded-xl border border-slate-200 p-2.5 dark:border-slate-800"
                    >
                      <div className="grid grid-cols-12 items-center gap-2">
                        <span className="col-span-1 text-center font-extrabold text-blue-700 dark:text-blue-400">
                          {letter}
                        </span>
                        <input
                          type="text"
                          value={String(qForm[opsiKey])}
                          onChange={(e) =>
                            setQForm((s) => ({ ...s, [opsiKey]: e.target.value }))
                          }
                          placeholder={`Teks pilihan ${letter}...`}
                          className={`rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800 ${
                            qForm.kategori === 'TKP' ? 'col-span-7' : 'col-span-8'
                          }`}
                        />

                        <label
                          className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-2 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 ${
                            qForm.kategori === 'TKP' ? 'col-span-2' : 'col-span-3'
                          }`}
                        >
                          {uploadingField === imgKey ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ImageIcon className="h-3.5 w-3.5 text-blue-600" />
                          )}
                          <span>{currentImg ? 'Ganti Gbr' : '+ Gambar'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              void handleCloudinaryUpload(imgKey, e.target.files?.[0] || null)
                            }
                          />
                        </label>

                        {qForm.kategori === 'TKP' && (
                          <input
                            type="number"
                            min={1}
                            max={5}
                            required
                            value={Number(qForm[skorKey])}
                            onChange={(e) =>
                              setQForm((s) => ({ ...s, [skorKey]: Number(e.target.value) }))
                            }
                            title={`Poin pilihan ${letter} (1-5)`}
                            className="col-span-2 rounded-xl border border-slate-300 px-2 py-2 text-center font-bold dark:border-slate-700 dark:bg-slate-800"
                          />
                        )}
                      </div>

                      {currentImg && (
                        <div className="mt-2 flex items-center gap-3 pl-8">
                          <img
                            src={currentImg}
                            alt={`Preview opsi ${letter}`}
                            className="max-h-20 w-auto rounded-lg border border-slate-200 object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => setQForm((s) => ({ ...s, [imgKey]: '' }))}
                            className="rounded-md bg-red-50 px-2 py-1 text-[10px] font-semibold text-red-700 hover:bg-red-100 dark:bg-red-950/60 dark:text-red-300"
                          >
                            Hapus Gambar {letter}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {qForm.kategori !== 'TKP' && (
                <div>
                  <label className="mb-1 block font-semibold">Kunci Jawaban Benar (5 Poin)</label>
                  <select
                    value={qForm.kunci_jawaban}
                    onChange={(e) =>
                      setQForm((s) => ({ ...s, kunci_jawaban: e.target.value as OptionLetter }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-bold dark:border-slate-700 dark:bg-slate-800"
                  >
                    {OPTION_LETTERS.map((l) => (
                      <option key={l} value={l}>
                        Pilihan {l}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block font-semibold">Pembahasan / Penjelasan</label>
                <textarea
                  rows={2}
                  value={qForm.penjelasan}
                  onChange={(e) => setQForm((s) => ({ ...s, penjelasan: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold dark:border-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingQ || Boolean(uploadingField)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {savingQ ? 'Menyimpan...' : 'Simpan Soal'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
