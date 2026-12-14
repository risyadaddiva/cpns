import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { ExamAttempt } from '@/models/ExamAttempt';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const currentUser = await getCurrentDbUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { attemptId } = await context.params;
    await connectToDatabase();

    const attempt = await ExamAttempt.findById(attemptId).lean();
    if (!attempt) {
      return NextResponse.json({ error: 'Hasil ujian tidak ditemukan.' }, { status: 404 });
    }

    if (attempt.userEmail !== currentUser.email && currentUser.role !== 'admin') {
      return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
    }

    return NextResponse.json({
      attemptId: String(attempt._id),
      packageId: String(attempt.packageId),
      result: {
        sessionId: attempt.sessionId,
        participantName: attempt.participantName,
        packageName: attempt.packageName,
        startTime: attempt.startTime,
        submittedAt: attempt.submittedAt,
        durationUsedSeconds: attempt.durationUsedSeconds,
        completionType: attempt.completionType,
        scoreTWK: attempt.scoreTWK,
        scoreTIU: attempt.scoreTIU,
        scoreTKP: attempt.scoreTKP,
        totalScore: attempt.totalScore,
        actualMaxTKP: attempt.actualMaxTKP,
        actualMaxTotal: attempt.actualMaxTotal,
        isTkpDistributionFullyStandard: attempt.isTkpDistributionFullyStandard,
        tkpNeedsReviewCount: attempt.tkpNeedsReviewCount,
        stats: attempt.stats,
        details: attempt.details,
      },
    });
  } catch (err) {
    console.error('GET /api/attempts/[attemptId] error:', err);
    return NextResponse.json({ error: 'Gagal memuat detail hasil ujian.' }, { status: 500 });
  }
}
