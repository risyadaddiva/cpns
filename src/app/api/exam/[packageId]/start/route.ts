import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { TryoutPackage } from '@/models/TryoutPackage';
import { Question } from '@/models/Question';
import { UserAccess } from '@/models/UserAccess';
import { isAccessCurrentlyValid } from '@/lib/access';
import { mapDbQuestionToRaw } from '@/lib/questionMapper';
import { createNewExamSession } from '@/lib/examSessionManager';

export const dynamic = 'force-dynamic';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ packageId: string }> }
) {
  try {
    const currentUser = await getCurrentDbUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Silakan login dengan Google terlebih dahulu.' },
        { status: 401 }
      );
    }

    const { packageId } = await context.params;
    await connectToDatabase();

    const pkg = await TryoutPackage.findById(packageId).lean();
    if (!pkg || (!pkg.isPublished && currentUser.role !== 'admin')) {
      return NextResponse.json({ error: 'Paket tryout tidak ditemukan.' }, { status: 404 });
    }

    // Verifikasi hak akses user (admin, paket gratis, atau memiliki UserAccess active)
    if (currentUser.role !== 'admin' && pkg.price > 0) {
      const access = await UserAccess.findOne({
        userEmail: currentUser.email,
        packageId: pkg._id,
        status: 'active',
      }).lean();

      if (!access || !isAccessCurrentlyValid(access)) {
        return NextResponse.json(
          {
            error:
              'Anda belum memiliki akses untuk paket ini. Silakan checkout dan konfirmasi ke WhatsApp Admin.',
          },
          { status: 403 }
        );
      }
    }

    const dbQuestions = await Question.find({ packageId: pkg._id })
      .sort({ nomor: 1 })
      .lean();

    if (dbQuestions.length === 0) {
      return NextResponse.json(
        { error: 'Paket ini belum memiliki soal. Hubungi admin.' },
        { status: 400 }
      );
    }

    const rawQuestions = dbQuestions.map((q) => mapDbQuestionToRaw(q, pkg.name));
    const session = createNewExamSession(
      currentUser.name,
      pkg.name,
      rawQuestions,
      Date.now(),
      pkg.durationMinutes || 100
    );

    return NextResponse.json({
      packageInfo: {
        id: String(pkg._id),
        name: pkg.name,
        durationMinutes: pkg.durationMinutes || 100,
        totalQuestions: rawQuestions.length,
      },
      session,
    });
  } catch (err) {
    console.error('POST /api/exam/[packageId]/start error:', err);
    return NextResponse.json({ error: 'Gagal memulai sesi ujian.' }, { status: 500 });
  }
}
