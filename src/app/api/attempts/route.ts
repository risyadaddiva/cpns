import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { ExamAttempt } from '@/models/ExamAttempt';
import { MINIMUM_PASS_SCORES } from '@/types/exam';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const currentUser = await getCurrentDbUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    const attempts = await ExamAttempt.find({ userEmail: currentUser.email })
      .select('-details')
      .sort({ submittedAt: -1 })
      .lean();

    return NextResponse.json({
      attempts: attempts.map((a) => ({
        id: String(a._id),
        sessionId: a.sessionId,
        packageId: String(a.packageId),
        packageName: a.packageName,
        participantName: a.participantName,
        submittedAt: a.submittedAt,
        durationUsedSeconds: a.durationUsedSeconds,
        completionType: a.completionType,
        scoreTWK: a.scoreTWK,
        scoreTIU: a.scoreTIU,
        scoreTKP: a.scoreTKP,
        totalScore: a.totalScore,
        isPassed:
          a.isPassed ??
          (a.scoreTWK >= MINIMUM_PASS_SCORES.TWK &&
            a.scoreTIU >= MINIMUM_PASS_SCORES.TIU &&
            a.scoreTKP >= MINIMUM_PASS_SCORES.TKP),
      })),
    });
  } catch (err) {
    console.error('GET /api/attempts error:', err);
    return NextResponse.json({ error: 'Gagal memuat riwayat pengerjaan.' }, { status: 500 });
  }
}
