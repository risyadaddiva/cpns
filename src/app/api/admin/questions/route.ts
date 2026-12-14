import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { Question } from '@/models/Question';
import { TryoutPackage } from '@/models/TryoutPackage';
import { validateSingleTkpQuestion } from '@/lib/dataValidation';
import { OPTION_LETTERS, OptionLetter, QuestionCategory } from '@/types/exam';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const packageId = searchParams.get('packageId');
    const kategori = searchParams.get('kategori');
    const q = (searchParams.get('q') || '').trim();

    await connectToDatabase();

    const filter: Record<string, unknown> = {};
    if (packageId && packageId !== 'ALL') {
      filter.packageId = packageId;
    }
    if (kategori && (kategori === 'TWK' || kategori === 'TIU' || kategori === 'TKP')) {
      filter.kategori = kategori;
    }
    if (q) {
      filter.soal = { $regex: q, $options: 'i' };
    }

    const questions = await Question.find(filter)
      .sort({ packageId: 1, nomor: 1 })
      .limit(500)
      .lean();

    return NextResponse.json({
      questions: questions.map((item) => ({
        id: String(item._id),
        packageId: String(item.packageId),
        nomor: item.nomor,
        kategori: item.kategori,
        soal: item.soal,
        soal_image: item.soal_image || '',
        opsi_A: item.opsi_A,
        opsi_B: item.opsi_B,
        opsi_C: item.opsi_C,
        opsi_D: item.opsi_D,
        opsi_E: item.opsi_E,
        gambar_A: item.gambar_A || '',
        gambar_B: item.gambar_B || '',
        gambar_C: item.gambar_C || '',
        gambar_D: item.gambar_D || '',
        gambar_E: item.gambar_E || '',
        kunci_jawaban: item.kunci_jawaban,
        skor_A: item.skor_A,
        skor_B: item.skor_B,
        skor_C: item.skor_C,
        skor_D: item.skor_D,
        skor_E: item.skor_E,
        penjelasan: item.penjelasan,
        status_validasi_tkp: item.status_validasi_tkp,
      })),
    });
  } catch (err) {
    console.error('GET /api/admin/questions error:', err);
    return NextResponse.json({ error: 'Gagal memuat daftar soal.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const body = (await req.json()) as {
      packageId?: string;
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

    if (!body.packageId) {
      return NextResponse.json({ error: 'Paket tujuan wajib dipilih.' }, { status: 400 });
    }

    const kategori = body.kategori;
    if (kategori !== 'TWK' && kategori !== 'TIU' && kategori !== 'TKP') {
      return NextResponse.json({ error: 'Kategori harus TWK, TIU, atau TKP.' }, { status: 400 });
    }

    const hasQuestion = Boolean(body.soal?.trim() || body.soal_image?.trim());
    const hasAllOptions =
      Boolean(body.opsi_A?.trim() || body.gambar_A?.trim()) &&
      Boolean(body.opsi_B?.trim() || body.gambar_B?.trim()) &&
      Boolean(body.opsi_C?.trim() || body.gambar_C?.trim()) &&
      Boolean(body.opsi_D?.trim() || body.gambar_D?.trim()) &&
      Boolean(body.opsi_E?.trim() || body.gambar_E?.trim());

    if (!hasQuestion || !hasAllOptions) {
      return NextResponse.json(
        { error: 'Pertanyaan dan kelima pilihan opsi A-E (teks atau gambar) wajib diisi.' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const pkg = await TryoutPackage.findById(body.packageId).lean();
    if (!pkg) {
      return NextResponse.json({ error: 'Paket tidak ditemukan.' }, { status: 404 });
    }

    let nomor = Number(body.nomor);
    if (!Number.isFinite(nomor) || nomor <= 0) {
      const last = await Question.findOne({ packageId: pkg._id }).sort({ nomor: -1 }).lean();
      nomor = (last?.nomor ?? 0) + 1;
    }

    let kunci = (body.kunci_jawaban || '').toUpperCase();
    let skor_A = Number(body.skor_A ?? 0);
    let skor_B = Number(body.skor_B ?? 0);
    let skor_C = Number(body.skor_C ?? 0);
    let skor_D = Number(body.skor_D ?? 0);
    let skor_E = Number(body.skor_E ?? 0);
    let statusTkp = 'tidak_berlaku';

    if (kategori === 'TWK' || kategori === 'TIU') {
      if (!OPTION_LETTERS.includes(kunci as OptionLetter)) {
        return NextResponse.json(
          { error: 'Kunci jawaban TWK/TIU harus A, B, C, D, atau E.' },
          { status: 400 }
        );
      }
      skor_A = kunci === 'A' ? 5 : 0;
      skor_B = kunci === 'B' ? 5 : 0;
      skor_C = kunci === 'C' ? 5 : 0;
      skor_D = kunci === 'D' ? 5 : 0;
      skor_E = kunci === 'E' ? 5 : 0;
    } else {
      const check = validateSingleTkpQuestion({
        id: 'new',
        paket: pkg.name,
        nomor,
        kategori: 'TKP',
        soal: (body.soal || '').trim(),
        options: {
          A: (body.opsi_A || '').trim(),
          B: (body.opsi_B || '').trim(),
          C: (body.opsi_C || '').trim(),
          D: (body.opsi_D || '').trim(),
          E: (body.opsi_E || '').trim(),
        },
        kunciJawaban: kunci,
        scores: { A: skor_A, B: skor_B, C: skor_C, D: skor_D, E: skor_E },
        penjelasan: (body.penjelasan || '').trim(),
        statusValidasiTkp: '',
      });
      statusTkp = check.isValidDistribution ? 'valid' : 'perlu_tinjau';
      if (!kunci) {
        const entries: Array<[OptionLetter, number]> = [
          ['A', skor_A],
          ['B', skor_B],
          ['C', skor_C],
          ['D', skor_D],
          ['E', skor_E],
        ];
        entries.sort((a, b) => b[1] - a[1]);
        kunci = entries[0][0];
      }
    }

    const created = await Question.create({
      packageId: pkg._id,
      nomor,
      kategori,
      soal: (body.soal || '').trim(),
      soal_image: (body.soal_image || '').trim(),
      opsi_A: (body.opsi_A || '').trim(),
      opsi_B: (body.opsi_B || '').trim(),
      opsi_C: (body.opsi_C || '').trim(),
      opsi_D: (body.opsi_D || '').trim(),
      opsi_E: (body.opsi_E || '').trim(),
      gambar_A: (body.gambar_A || '').trim(),
      gambar_B: (body.gambar_B || '').trim(),
      gambar_C: (body.gambar_C || '').trim(),
      gambar_D: (body.gambar_D || '').trim(),
      gambar_E: (body.gambar_E || '').trim(),
      kunci_jawaban: kunci,
      skor_A,
      skor_B,
      skor_C,
      skor_D,
      skor_E,
      penjelasan: (body.penjelasan || '').trim(),
      status_validasi_tkp: statusTkp,
    });

    return NextResponse.json({
      question: {
        id: String(created._id),
        packageId: String(created.packageId),
        nomor: created.nomor,
        kategori: created.kategori,
        soal: created.soal,
        soal_image: created.soal_image,
        opsi_A: created.opsi_A,
        opsi_B: created.opsi_B,
        opsi_C: created.opsi_C,
        opsi_D: created.opsi_D,
        opsi_E: created.opsi_E,
        gambar_A: created.gambar_A,
        gambar_B: created.gambar_B,
        gambar_C: created.gambar_C,
        gambar_D: created.gambar_D,
        gambar_E: created.gambar_E,
        kunci_jawaban: created.kunci_jawaban,
        skor_A: created.skor_A,
        skor_B: created.skor_B,
        skor_C: created.skor_C,
        skor_D: created.skor_D,
        skor_E: created.skor_E,
        penjelasan: created.penjelasan,
        status_validasi_tkp: created.status_validasi_tkp,
      },
    });
  } catch (err) {
    console.error('POST /api/admin/questions error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan soal baru.' }, { status: 500 });
  }
}
