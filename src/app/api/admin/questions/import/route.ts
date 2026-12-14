import { NextRequest, NextResponse } from 'next/server';
import { Types } from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { TryoutPackage } from '@/models/TryoutPackage';
import { Question } from '@/models/Question';
import { parseSpreadsheetBuffer } from '@/lib/questionMapper';

export const dynamic = 'force-dynamic';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const targetPackageId = (formData.get('targetPackageId') as string | null) || '';
    const replaceExisting = formData.get('replaceExisting') === 'true';

    if (!file) {
      return NextResponse.json(
        { error: 'File Excel (.xlsx/.xls) atau CSV wajib diunggah.' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    let defaultPackageName = 'Paket 1';
    let fixedTargetPackage: { _id: Types.ObjectId; name: string } | null = null;

    if (targetPackageId && targetPackageId !== 'BY_COLUMN') {
      const pkgDoc = await TryoutPackage.findById(targetPackageId).lean();
      if (!pkgDoc) {
        return NextResponse.json({ error: 'Paket tujuan tidak ditemukan.' }, { status: 404 });
      }
      fixedTargetPackage = pkgDoc;
      defaultPackageName = pkgDoc.name;
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const { rows, errors } = parseSpreadsheetBuffer(buffer, defaultPackageName);

    if (rows.length === 0) {
      return NextResponse.json(
        {
          error: 'Tidak ada baris soal yang valid untuk diimpor.',
          rowErrors: errors,
        },
        { status: 400 }
      );
    }

    const groupedByTargetPkg = new Map<string, typeof rows>();
    for (const r of rows) {
      const key = fixedTargetPackage ? fixedTargetPackage.name : r.paket;
      const list = groupedByTargetPkg.get(key) ?? [];
      list.push(r);
      groupedByTargetPkg.set(key, list);
    }

    let insertedCount = 0;
    const affectedPackages: Array<{ name: string; inserted: number }> = [];

    for (const [pkgName, pkgRows] of groupedByTargetPkg.entries()) {
      let pkgDoc = fixedTargetPackage
        ? fixedTargetPackage
        : await TryoutPackage.findOne({ name: pkgName }).lean();

      if (!pkgDoc) {
        const count = await TryoutPackage.countDocuments();
        const createdPkg = await TryoutPackage.create({
          name: pkgName,
          slug: slugify(pkgName),
          description: `Simulasi Tryout SKD CPNS ${pkgName} (TWK, TIU, TKP).`,
          price: 25000,
          durationMinutes: 100,
          isPublished: true,
          sortOrder: count + 1,
        });
        pkgDoc = createdPkg.toObject();
      }

      if (replaceExisting) {
        await Question.deleteMany({ packageId: pkgDoc._id });
      }

      const docs = pkgRows.map((item) => ({
        packageId: pkgDoc!._id,
        nomor: item.nomor,
        kategori: item.kategori,
        soal: item.soal,
        soal_image: item.soal_image,
        opsi_A: item.opsi_A,
        opsi_B: item.opsi_B,
        opsi_C: item.opsi_C,
        opsi_D: item.opsi_D,
        opsi_E: item.opsi_E,
        gambar_A: item.gambar_A,
        gambar_B: item.gambar_B,
        gambar_C: item.gambar_C,
        gambar_D: item.gambar_D,
        gambar_E: item.gambar_E,
        kunci_jawaban: item.kunci_jawaban,
        skor_A: item.skor_A,
        skor_B: item.skor_B,
        skor_C: item.skor_C,
        skor_D: item.skor_D,
        skor_E: item.skor_E,
        penjelasan: item.penjelasan,
        status_validasi_tkp: item.status_validasi_tkp,
      }));

      await Question.insertMany(docs);
      insertedCount += docs.length;
      affectedPackages.push({ name: pkgName, inserted: docs.length });
    }

    return NextResponse.json({
      success: true,
      insertedCount,
      affectedPackages,
      rowErrors: errors,
    });
  } catch (err) {
    console.error('POST /api/admin/questions/import error:', err);
    return NextResponse.json(
      { error: 'Gagal memproses file Excel/CSV soal.' },
      { status: 500 }
    );
  }
}
