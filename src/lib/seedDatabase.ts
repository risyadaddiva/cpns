import fs from 'fs';
import path from 'path';
import { connectToDatabase } from './mongodb';
import { TryoutPackage } from '@/models/TryoutPackage';
import { Question } from '@/models/Question';
import { StoreSettings } from '@/models/StoreSettings';
import { parseSpreadsheetBuffer } from './questionMapper';

let seedPromise: Promise<void> | null = null;

export async function ensureStoreSettingsSeeded(): Promise<void> {
  await connectToDatabase();
  const existing = await StoreSettings.findOne({ key: 'default' });
  if (!existing) {
    await StoreSettings.create({
      key: 'default',
      storeName: 'AyoCPNS — Tryout CAT SKD',
      whatsappNumber: '6281234567890',
      qrisMerchantName: 'AyoCPNS Official Store',
      qrisImageUrl: '',
      cloudinaryCloudName: '',
      paymentInstructions:
        'Scan QRIS di atas melalui e-wallet (GoPay, OVO, DANA, ShopeePay) atau Mobile Banking. Setelah melakukan pembayaran, klik tombol Konfirmasi ke WhatsApp Admin dan kirimkan bukti transfer agar akses paket soal langsung diaktifkan.',
    });
  }
}

export async function seedInitialPackagesFromExcel(forceReset = false): Promise<{
  seededPackages: number;
  seededQuestions: number;
}> {
  await connectToDatabase();
  await ensureStoreSettingsSeeded();

  const existingPkgCount = await TryoutPackage.countDocuments();
  if (!forceReset && existingPkgCount > 0) {
    return { seededPackages: 0, seededQuestions: 0 };
  }

  const xlsxPath = path.resolve(process.cwd(), 'public', 'Paket_Soal_1.xlsx');
  if (!fs.existsSync(xlsxPath)) {
    return { seededPackages: 0, seededQuestions: 0 };
  }

  if (forceReset) {
    await Question.deleteMany({});
    await TryoutPackage.deleteMany({});
  }

  const buffer = fs.readFileSync(xlsxPath);
  const { rows } = parseSpreadsheetBuffer(buffer, 'Paket 1');

  const pkgDoc = await TryoutPackage.create({
    name: 'Paket 1',
    slug: 'paket-1',
    description:
      'Simulasi Tryout SKD CPNS Paket 1 (30 TWK, 35 TIU, 45 TKP) sesuai standar CAT BKN lengkap dengan pembahasan.',
    price: 25000,
    originalPrice: 49000,
    durationMinutes: 100,
    isPublished: true,
    sortOrder: 1,
  });

  const docs = rows.map((q) => ({
    packageId: pkgDoc._id,
    nomor: q.nomor,
    kategori: q.kategori,
    soal: q.soal,
    soal_image: q.soal_image,
    opsi_A: q.opsi_A,
    opsi_B: q.opsi_B,
    opsi_C: q.opsi_C,
    opsi_D: q.opsi_D,
    opsi_E: q.opsi_E,
    gambar_A: q.gambar_A,
    gambar_B: q.gambar_B,
    gambar_C: q.gambar_C,
    gambar_D: q.gambar_D,
    gambar_E: q.gambar_E,
    kunci_jawaban: q.kunci_jawaban,
    skor_A: q.skor_A,
    skor_B: q.skor_B,
    skor_C: q.skor_C,
    skor_D: q.skor_D,
    skor_E: q.skor_E,
    penjelasan: q.penjelasan,
    status_validasi_tkp: q.status_validasi_tkp,
  }));

  if (docs.length > 0) {
    await Question.insertMany(docs);
  }

  return { seededPackages: 1, seededQuestions: docs.length };
}

export async function ensureInitialPackagesSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seedInitialPackagesFromExcel(false)
      .then(() => undefined)
      .catch((err) => {
        seedPromise = null;
        throw err;
      });
  }
  return seedPromise;
}
