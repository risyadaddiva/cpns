# AyoCPNS — Platform Penjualan & Simulasi Tryout CBT CPNS

Aplikasi web **Computer Based Test (CBT)** komersial untuk penjualan paket dan simulasi ujian Seleksi Kompetensi Dasar (SKD) CPNS menggunakan **Next.js (App Router), TypeScript, Tailwind CSS, MongoDB (Mongoose), NextAuth (Google OAuth), SheetJS (`xlsx`), dan Lucide React**.

---

## Alur & Fitur Utama

### 1. Halaman Katalog & Checkout User
- **Katalog Paket (`/`)**: Menampilkan daftar paket soal beserta harga, deskripsi, durasi, dan komposisi soal (`TWK`, `TIU`, `TKP`) dari MongoDB.
- **Autentikasi Google (`/login`)**: Login langsung menggunakan akun Google (`next-auth`).
- **Checkout QRIS & WhatsApp (`/checkout/[orderId]`)**: User yang melakukan checkout akan mendapatkan kode pesanan, tampilan **QRIS pembayaran**, dan tombol **Konfirmasi ke WhatsApp Admin** dengan format pesan otomatis.
- **Paket & Riwayat Saya (`/paket-saya`)**: Menampilkan seluruh paket yang sudah diaktifkan oleh admin serta riwayat skor dan pembahasan dari setiap percobaan.
- **Ujian CBT (`/ujian/[packageId]`)**:
  - Proteksi akses di sisi server (hanya user yang memiliki akses aktif yang bisa memulai dan mengirim jawaban).
  - Pengacakan soal terpisah per kategori (TWK, TIU, TKP) dan pengacakan opsi `A–E`.
  - Timer hitung mundur berbasis timestamp (`LocalStorage` backup tahan *refresh*) + *auto-submit* anti *double-submit*.
  - Paket soal yang sudah selesai dikerjakan **dapat dikerjakan ulang kapan saja**.
- **Hasil & Pembahasan (`/hasil/[attemptId]`)**: Ringkasan nilai TWK, TIU, TKP, Total, grafik/progress bar, statistik pengerjaan, pembahasan lengkap, cetak hasil, dan tombol **Kerjakan Lagi**.

### 2. Panel Admin (`/admin`)
- **Pesanan & Akses User**: Melihat daftar checkout masuk (`Pending`/`Disetujui`/`Ditolak`), klik **Berikan Akses**, atau berikan/cabut akses paket secara langsung berdasarkan email Google user.
- **Paket & Harga**: Tambah, edit harga jual/harga coret, durasi, deskripsi, status tampil/draft, dan hapus paket soal.
- **Bank Soal (Manual, Gambar Cloudinary & Upload Excel/CSV)**:
  - Input atau edit soal secara manual (mendukung TWK, TIU, TKP serta upload gambar untuk pertanyaan dan setiap pilihan jawaban melalui Cloudinary).
  - Download **Template Excel (`.xlsx`)** sesuai format `Paket_Soal_1.xlsx` (`no, kategori, Soal, Pilihan_A..E, POIN A..E, penjelasan`) dan upload massal file `.xlsx`, `.xls`, atau `.csv`.
- **Pengaturan QRIS, WhatsApp Admin & Cloudinary**: Atur nomor WhatsApp Admin, nama merchant QRIS, upload gambar QRIS, instruksi pembayaran, dan Cloud Name Cloudinary.

---

## Konfigurasi & Cara Menjalankan

1. Salin `.env.example` menjadi `.env.local` dan lengkapi variabel `MONGODB_URI`, `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_SETUP_KEY`, serta `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, dan `CLOUDINARY_API_SECRET`.
2. Pastikan di **Google Cloud Console &rarr; Credentials**, *Authorized redirect URI* sudah menambahkan:
   - `http://localhost:3000/api/auth/callback/google`
3. Jalankan server pengembangan lokal:
   ```bash
   npm install
   npm run dev
   ```
4. Buka `http://localhost:3000`. Pada akses pertama saat koleksi `packages` masih kosong, aplikasi otomatis melakukan *seeding* `Paket 1` (110 soal) dari `public/Paket_Soal_1.xlsx` ke database MongoDB `ayocpns`.
5. Untuk menjadi Admin pertama: login dengan akun Google lalu buka `/admin` dan masukkan `ADMIN_SETUP_KEY` (atau isi `ADMIN_EMAILS` pada `.env.local`).
