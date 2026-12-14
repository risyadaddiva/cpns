import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { Question } from '@/models/Question';
import { validateSingleTkpQuestion } from '@/lib/dataValidation';
import { OPTION_LETTERS, OptionLetter, QuestionCategory } from '@/types/exam';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ questionId: string }> }
) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const { questionId } = await context.params;
    const body = (await req.json()) as {
      nomor?: number;
      kategori?: QuestionCategory;
      soal?: string;
      soal_image?: string;
      opsi_A?: string;
      opsi_B?: string;
      opsi_C?: string;
      opsi_D?: string;
      opsi_E?: string;
      gambar_A?: string;
      gambar_B?: string;
      gambar_C?: string;
      gambar_D?: string;
      gambar_E?: string;
      kunci_jawaban?: string;
      skor_A?: number;
      skor_B?: number;
      skor_C?: number;
      skor_D?: number;
      skor_E?: number;
      penjelasan?: string;
    };

    await connectToDatabase();
    const doc = await Question.findById(questionId);
    if (!doc) {
      return NextResponse.json({ error: 'Soal tidak ditemukan.' }, { status: 404 });
    }

    if (body.nomor !== undefined) doc.nomor = Number(body.nomor);
    if (body.kategori === 'TWK' || body.kategori === 'TIU' || body.kategori === 'TKP') {
      doc.kategori = body.kategori;
    }
    if (typeof body.soal === 'string') doc.soal = body.soal.trim();
    if (typeof body.soal_image === 'string') doc.soal_image = body.soal_image.trim();
    if (typeof body.opsi_A === 'string') doc.opsi_A = body.opsi_A.trim();
    if (typeof body.opsi_B === 'string') doc.opsi_B = body.opsi_B.trim();
    if (typeof body.opsi_C === 'string') doc.opsi_C = body.opsi_C.trim();
    if (typeof body.opsi_D === 'string') doc.opsi_D = body.opsi_D.trim();
    if (typeof body.opsi_E === 'string') doc.opsi_E = body.opsi_E.trim();
    if (typeof body.gambar_A === 'string') doc.gambar_A = body.gambar_A.trim();
    if (typeof body.gambar_B === 'string') doc.gambar_B = body.gambar_B.trim();
    if (typeof body.gambar_C === 'string') doc.gambar_C = body.gambar_C.trim();
    if (typeof body.gambar_D === 'string') doc.gambar_D = body.gambar_D.trim();
    if (typeof body.gambar_E === 'string') doc.gambar_E = body.gambar_E.trim();
    if (typeof body.penjelasan === 'string') doc.penjelasan = body.penjelasan.trim();

    if (doc.kategori === 'TWK' || doc.kategori === 'TIU') {
      const kunci = (body.kunci_jawaban ?? doc.kunci_jawaban).toUpperCase();
      if (!OPTION_LETTERS.includes(kunci as OptionLetter)) {
        return NextResponse.json(
          { error: 'Kunci jawaban TWK/TIU harus A, B, C, D, atau E.' },
          { status: 400 }
        );
      }
      doc.kunci_jawaban = kunci;
      doc.skor_A = kunci === 'A' ? 5 : 0;
      doc.skor_B = kunci === 'B' ? 5 : 0;
      doc.skor_C = kunci === 'C' ? 5 : 0;
      doc.skor_D = kunci === 'D' ? 5 : 0;
      doc.skor_E = kunci === 'E' ? 5 : 0;
      doc.status_validasi_tkp = 'tidak_berlaku';
    } else {
      if (body.skor_A !== undefined) doc.skor_A = Number(body.skor_A);
      if (body.skor_B !== undefined) doc.skor_B = Number(body.skor_B);
      if (body.skor_C !== undefined) doc.skor_C = Number(body.skor_C);
      if (body.skor_D !== undefined) doc.skor_D = Number(body.skor_D);
      if (body.skor_E !== undefined) doc.skor_E = Number(body.skor_E);
      if (typeof body.kunci_jawaban === 'string') {
        doc.kunci_jawaban = body.kunci_jawaban.toUpperCase();
      }
      const check = validateSingleTkpQuestion({
        id: String(doc._id),
        paket: 'edit',
        nomor: doc.nomor,
        kategori: 'TKP',
        soal: doc.soal,
        options: {
          A: doc.opsi_A,
          B: doc.opsi_B,
          C: doc.opsi_C,
          D: doc.opsi_D,
          E: doc.opsi_E,
        },
        kunciJawaban: doc.kunci_jawaban,
        scores: {
          A: doc.skor_A,
          B: doc.skor_B,
          C: doc.skor_C,
          D: doc.skor_D,
          E: doc.skor_E,
        },
        penjelasan: doc.penjelasan,
        statusValidasiTkp: doc.status_validasi_tkp,
      });
      doc.status_validasi_tkp = check.isValidDistribution ? 'valid' : 'perlu_tinjau';
    }

    await doc.save();

    return NextResponse.json({
      question: {
        id: String(doc._id),
        packageId: String(doc.packageId),
        nomor: doc.nomor,
        kategori: doc.kategori,
        soal: doc.soal,
        soal_image: doc.soal_image,
        opsi_A: doc.opsi_A,
        opsi_B: doc.opsi_B,
        opsi_C: doc.opsi_C,
        opsi_D: doc.opsi_D,
        opsi_E: doc.opsi_E,
        gambar_A: doc.gambar_A,
        gambar_B: doc.gambar_B,
        gambar_C: doc.gambar_C,
        gambar_D: doc.gambar_D,
        gambar_E: doc.gambar_E,
        kunci_jawaban: doc.kunci_jawaban,
        skor_A: doc.skor_A,
        skor_B: doc.skor_B,
        skor_C: doc.skor_C,
        skor_D: doc.skor_D,
        skor_E: doc.skor_E,
        penjelasan: doc.penjelasan,
        status_validasi_tkp: doc.status_validasi_tkp,
      },
    });
  } catch (err) {
    console.error('PATCH /api/admin/questions/[questionId] error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui soal.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ questionId: string }> }
) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const { questionId } = await context.params;
    await connectToDatabase();
    const deleted = await Question.findByIdAndDelete(questionId);
    if (!deleted) {
      return NextResponse.json({ error: 'Soal tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/admin/questions/[questionId] error:', err);
    return NextResponse.json({ error: 'Gagal menghapus soal.' }, { status: 500 });
  }
}
