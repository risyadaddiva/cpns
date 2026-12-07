# Simulasi CBT Tryout CPNS (SKD: TWK, TIU, TKP)

Aplikasi web **Computer Based Test (CBT)** modern dan responsif untuk simulasi ujian Seleksi Kompetensi Dasar (SKD) CPNS menggunakan **Next.js (App Router), TypeScript, Tailwind CSS, dan Lucide React**.

Seluruh pemrosesan bank soal CSV, pengacakan soal & opsi jawaban, manajemen waktu mundur 100 menit, penyimpanan progres ujian sementara (`LocalStorage`), hingga perhitungan nilai otomatis dijalankan **100% di sisi client** tanpa database maupun backend.

---

## Cara Menjalankan Aplikasi

1. Masuk ke direktori proyek:
   ```bash
   cd "d:/!ricad/CPNS/TO"
   ```
2. Instal dependensi (jika belum):
   ```bash
   npm install
   ```
3. Jalankan server pengembangan lokal:
   ```bash
   npm run dev
   ```
4. Buka browser dan akses `http://localhost:3000`.

Untuk menjalankan pengujian otomatis:
```bash
npm test
```

---

## Fitur Utama

- **Alur Simulasi Resmi**: Landing Page $\rightarrow$ Identitas Peserta $\rightarrow$ Pemilihan 5 Paket Soal $\rightarrow$ Konfirmasi Ujian $\rightarrow$ Pengerjaan CBT $\rightarrow$ Ringkasan Hasil & Pembahasan Lengkap.
- **Pengacakan Terpisah & Aman**: Urutan soal diacak secara terpisah untuk **TWK (1–30)**, **TIU (31–65)**, dan **TKP (66–110)** beserta urutan pilihan **A–E**. Kunci jawaban dan skor opsi tidak disimpan ke `LocalStorage` selama ujian berlangsung.
- **Timer 100 Menit Berbasis Timestamp**: Hitung mundur `100:00` (`MM:SS`) tetap akurat ketika halaman direfresh, dilengkapi peringatan visual saat sisa waktu `< 15 menit` dan `< 5 menit`, serta **Auto-Submit** bebas *double-submit* saat mencapai `00:00`.
- **Sistem Penilaian SKD**:
  - **TWK (30 soal)**: Benar `+5`, Salah/Kosong `0` (Maks `150`).
  - **TIU (35 soal)**: Benar `+5`, Salah/Kosong `0` (Maks `175`).
  - **TKP (45 soal)**: Bobot bertingkat `1–5` sesuai nilai opsi pada CSV, Kosong `0` (Target Maks `225`).
- **Validasi Bank Soal CSV & Transparansi Data TKP**: Memeriksa komposisi paket, kelengkapan opsi, serta mendeteksi soal TKP dengan skor duplikat (`perlu_tinjau`) tanpa mengarang skor pengganti.
- **Tema Light & Dark Mode**: Tersimpan otomatis di `LocalStorage` dan konsisten di seluruh halaman.
