import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { TryoutPackage } from '@/models/TryoutPackage';
import { Question } from '@/models/Question';
import { UserAccess } from '@/models/UserAccess';
import { ExamAttempt } from '@/models/ExamAttempt';
import { mapDbQuestionToRaw } from '@/lib/questionMapper';
import { evaluateExamSession } from '@/lib/scoringEngine';
import { CompletionType, ExamSession } from '@/types/exam';
import { MINIMUM_PASS_SCORES } from '@/types/exam';
import { isAccessCurrentlyValid } from '@/lib/access';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ packageId: string }> }
) {
  try {
    const currentUser = await getCurrentDbUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { packageId } = await context.params;
    const body = (await req.json()) as {
      session?: ExamSession;
      completionType?: CompletionType;
    };

    const clientSession = body.session;
    const completionType: CompletionType =
      body.completionType === 'auto_submit' ? 'auto_submit' : 'manual';

    if (!clientSession || !clientSession.sessionId || !Array.isArray(clientSession.questions)) {
      return NextResponse.json({ error: 'Data sesi ujian tidak valid.' }, { status: 400 });
    }

    await connectToDatabase();

    // Anti double-submit idempotency di database
    const existingAttempt = await ExamAttempt.findOne({
      sessionId: clientSession.sessionId,
      userEmail: currentUser.email,
    }).lean();

    if (existingAttempt) {
      return NextResponse.json({
        attemptId: String(existingAttempt._id),
        result: {
          ...existingAttempt,
          id: String(existingAttempt._id),
        },
      });
    }

    const pkg = await TryoutPackage.findById(packageId).lean();
    if (!pkg) {
      return NextResponse.json({ error: 'Paket tryout tidak ditemukan.' }, { status: 404 });
    }

    if (currentUser.role !== 'admin' && pkg.price > 0) {
      const access = await UserAccess.findOne({
        userEmail: currentUser.email,
        packageId: pkg._id,
        status: 'active',
      }).lean();

      if (!access || !isAccessCurrentlyValid(access)) {
        return NextResponse.json({ error: 'Akses paket tidak valid.' }, { status: 403 });
      }
    }

    const dbQuestions = await Question.find({ packageId: pkg._id }).lean();
    const rawQuestions = dbQuestions.map((q) => mapDbQuestionToRaw(q, pkg.name));

    const now = Date.now();
    const effectiveSubmittedAt =
      completionType === 'auto_submit'
        ? Math.min(now, clientSession.endTime)
        : now;

    const evaluated = evaluateExamSession(
      {
        ...clientSession,
        participantName: currentUser.name || clientSession.participantName,
        packageName: pkg.name,
      },
      rawQuestions,
      completionType,
      Math.max(clientSession.startTime, effectiveSubmittedAt)
    );
    const isPassed =
      evaluated.scoreTWK >= MINIMUM_PASS_SCORES.TWK &&
      evaluated.scoreTIU >= MINIMUM_PASS_SCORES.TIU &&
      evaluated.scoreTKP >= MINIMUM_PASS_SCORES.TKP;
    const result = { ...evaluated, isPassed, passThresholds: MINIMUM_PASS_SCORES };

    const savedAttempt = await ExamAttempt.create({
      sessionId: evaluated.sessionId,
      userId: currentUser.id,
      userEmail: currentUser.email,
      participantName: evaluated.participantName,
      packageId: pkg._id,
      packageName: evaluated.packageName,
      startTime: evaluated.startTime,
      submittedAt: evaluated.submittedAt,
      durationUsedSeconds: evaluated.durationUsedSeconds,
      completionType: evaluated.completionType,
      scoreTWK: evaluated.scoreTWK,
      scoreTIU: evaluated.scoreTIU,
      scoreTKP: evaluated.scoreTKP,
      totalScore: evaluated.totalScore,
      isPassed,
      passThresholds: MINIMUM_PASS_SCORES,
      actualMaxTKP: evaluated.actualMaxTKP,
      actualMaxTotal: evaluated.actualMaxTotal,
      isTkpDistributionFullyStandard: evaluated.isTkpDistributionFullyStandard,
      tkpNeedsReviewCount: evaluated.tkpNeedsReviewCount,
      stats: evaluated.stats,
      details: evaluated.details,
    });

    return NextResponse.json({
      attemptId: String(savedAttempt._id),
      result,
    });
  } catch (err) {
    console.error('POST /api/exam/[packageId]/submit error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan dan menilai hasil ujian.' }, { status: 500 });
  }
}
