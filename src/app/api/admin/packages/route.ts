import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { ensureInitialPackagesSeeded } from '@/lib/seedDatabase';
import { TryoutPackage } from '@/models/TryoutPackage';
import { Question } from '@/models/Question';
import { UserAccess } from '@/models/UserAccess';
import { isAccessCurrentlyValid } from '@/lib/access';

export const dynamic = 'force-dynamic';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function GET() {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    await connectToDatabase();
    await ensureInitialPackagesSeeded();

    const [packages, qStats, accessCounts] = await Promise.all([
      TryoutPackage.find().sort({ sortOrder: 1, createdAt: 1 }).lean(),
      Question.aggregate<{ _id: { packageId: string; kategori: string }; count: number }>([
        {
          $group: {
            _id: { packageId: '$packageId', kategori: '$kategori' },
            count: { $sum: 1 },
          },
        },
      ]),
      UserAccess.find({ status: 'active' }).lean(),
    ]);

    const qMap = new Map<string, { TWK: number; TIU: number; TKP: number; total: number }>();
    for (const row of qStats) {
      const pid = String(row._id.packageId);
      const curr = qMap.get(pid) ?? { TWK: 0, TIU: 0, TKP: 0, total: 0 };
      const kat = row._id.kategori as 'TWK' | 'TIU' | 'TKP';
      if (kat === 'TWK' || kat === 'TIU' || kat === 'TKP') curr[kat] = row.count;
      curr.total = curr.TWK + curr.TIU + curr.TKP;
      qMap.set(pid, curr);
    }

    const accMap = new Map<string, number>();
    for (const access of accessCounts) {
      if (!isAccessCurrentlyValid(access)) continue;
      const packageId = String(access.packageId);
      accMap.set(packageId, (accMap.get(packageId) ?? 0) + 1);
    }

    return NextResponse.json({
      packages: packages.map((p) => {
        const pid = String(p._id);
        return {
          id: pid,
          name: p.name,
          slug: p.slug,
          description: p.description,
          price: p.price,
          originalPrice: p.originalPrice ?? null,
          durationMinutes: p.durationMinutes,
          isPublished: p.isPublished,
          sortOrder: p.sortOrder,
          counts: qMap.get(pid) ?? { TWK: 0, TIU: 0, TKP: 0, total: 0 },
          activeUsersCount: accMap.get(pid) ?? 0,
        };
      }),
    });
  } catch (err) {
    console.error('GET /api/admin/packages error:', err);
    return NextResponse.json({ error: 'Gagal memuat paket admin.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const body = (await req.json()) as {
      name?: string;
      description?: string;
      price?: number;
      originalPrice?: number | null;
      durationMinutes?: number;
      isPublished?: boolean;
    };

    const name = (body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'Nama paket wajib diisi.' }, { status: 400 });
    }

    await connectToDatabase();
    const existing = await TryoutPackage.findOne({
      $or: [{ name }, { slug: slugify(name) }],
    }).lean();

    if (existing) {
      return NextResponse.json(
        { error: `Paket dengan nama "${name}" sudah ada.` },
        { status: 409 }
      );
    }

    const totalPackages = await TryoutPackage.countDocuments();
    const created = await TryoutPackage.create({
      name,
      slug: slugify(name),
      description: (body.description || '').trim(),
      price: Math.max(0, Number(body.price ?? 25000)),
      originalPrice:
        body.originalPrice && Number(body.originalPrice) > 0
          ? Number(body.originalPrice)
          : null,
      durationMinutes: Math.max(1, Number(body.durationMinutes ?? 100)),
      isPublished: body.isPublished ?? true,
      sortOrder: totalPackages + 1,
    });

    return NextResponse.json({
      package: {
        id: String(created._id),
        name: created.name,
        slug: created.slug,
        description: created.description,
        price: created.price,
        originalPrice: created.originalPrice ?? null,
        durationMinutes: created.durationMinutes,
        isPublished: created.isPublished,
        sortOrder: created.sortOrder,
      },
    });
  } catch (err) {
    console.error('POST /api/admin/packages error:', err);
    return NextResponse.json({ error: 'Gagal membuat paket baru.' }, { status: 500 });
  }
}
