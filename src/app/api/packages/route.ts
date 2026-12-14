import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ensureInitialPackagesSeeded } from '@/lib/seedDatabase';
import { getCurrentDbUser } from '@/lib/auth';
import { TryoutPackage } from '@/models/TryoutPackage';
import { Question } from '@/models/Question';
import { UserAccess } from '@/models/UserAccess';
import { Order } from '@/models/Order';
import { ExamAttempt } from '@/models/ExamAttempt';
import { StoreSettings } from '@/models/StoreSettings';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectToDatabase();
    await ensureInitialPackagesSeeded();

    const [packages, questionCounts, settings, currentUser] = await Promise.all([
      TryoutPackage.find({ isPublished: true }).sort({ sortOrder: 1, createdAt: 1 }).lean(),
      Question.aggregate<{ _id: { packageId: string; kategori: string }; count: number }>([
        {
          $group: {
            _id: { packageId: '$packageId', kategori: '$kategori' },
            count: { $sum: 1 },
          },
        },
      ]),
      StoreSettings.findOne({ key: 'default' }).lean(),
      getCurrentDbUser(),
    ]);

    const countsByPkg = new Map<string, { TWK: number; TIU: number; TKP: number; total: number }>();
    for (const row of questionCounts) {
      const pid = String(row._id.packageId);
      const curr = countsByPkg.get(pid) ?? { TWK: 0, TIU: 0, TKP: 0, total: 0 };
      const kat = row._id.kategori as 'TWK' | 'TIU' | 'TKP';
      if (kat === 'TWK' || kat === 'TIU' || kat === 'TKP') {
        curr[kat] = row.count;
      }
      curr.total = curr.TWK + curr.TIU + curr.TKP;
      countsByPkg.set(pid, curr);
    }

    const accessSet = new Set<string>();
    const pendingOrderByPkg = new Map<string, { id: string; orderCode: string }>();
    const attemptsByPkg = new Map<
      string,
      { count: number; latestAttemptId: string; latestScore: number }
    >();

    if (currentUser) {
      const [accessList, pendingOrders, attempts] = await Promise.all([
        UserAccess.find({ userEmail: currentUser.email, status: 'active' }).lean(),
        Order.find({ userEmail: currentUser.email, status: 'pending' })
          .sort({ createdAt: -1 })
          .lean(),
        ExamAttempt.find({ userEmail: currentUser.email })
          .select('_id packageId totalScore submittedAt')
          .sort({ submittedAt: -1 })
          .lean(),
      ]);

      for (const acc of accessList) {
        accessSet.add(String(acc.packageId));
      }
      for (const ord of pendingOrders) {
        const pid = String(ord.packageId);
        if (!pendingOrderByPkg.has(pid)) {
          pendingOrderByPkg.set(pid, { id: String(ord._id), orderCode: ord.orderCode });
        }
      }
      for (const att of attempts) {
        const pid = String(att.packageId);
        const curr = attemptsByPkg.get(pid);
        if (!curr) {
          attemptsByPkg.set(pid, {
            count: 1,
            latestAttemptId: String(att._id),
            latestScore: att.totalScore,
          });
        } else {
          curr.count += 1;
        }
      }
    }

    const items = packages.map((pkg) => {
      const pid = String(pkg._id);
      const counts = countsByPkg.get(pid) ?? { TWK: 0, TIU: 0, TKP: 0, total: 0 };
      const pendingOrder = pendingOrderByPkg.get(pid) ?? null;
      const attemptInfo = attemptsByPkg.get(pid) ?? null;
      const hasAccess =
        currentUser?.role === 'admin' || accessSet.has(pid) || pkg.price === 0;

      return {
        id: pid,
        name: pkg.name,
        slug: pkg.slug,
        description: pkg.description,
        price: pkg.price,
        originalPrice: pkg.originalPrice ?? null,
        durationMinutes: pkg.durationMinutes,
        counts,
        hasAccess,
        pendingOrder,
        attemptCount: attemptInfo?.count ?? 0,
        latestAttemptId: attemptInfo?.latestAttemptId ?? null,
        latestScore: attemptInfo?.latestScore ?? null,
      };
    });

    return NextResponse.json({
      packages: items,
      store: settings
        ? {
            storeName: settings.storeName,
            whatsappNumber: settings.whatsappNumber,
          }
        : null,
    });
  } catch (err) {
    console.error('GET /api/packages error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat daftar paket tryout.' },
      { status: 500 }
    );
  }
}
