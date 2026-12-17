import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { PackageBundle } from '@/models/PackageBundle';
import { TryoutPackage } from '@/models/TryoutPackage';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    await connectToDatabase();
    const [bundles, packages] = await Promise.all([
      PackageBundle.find().populate('packageIds', 'name price').sort({ createdAt: -1 }).lean(),
      TryoutPackage.find().select('_id name price').sort({ sortOrder: 1 }).lean(),
    ]);
    return NextResponse.json({
      bundles: bundles.map((bundle) => ({
        id: String(bundle._id), name: bundle.name, description: bundle.description,
        packageIds: bundle.packageIds.map((pkg) => String((pkg as unknown as { _id: unknown })._id ?? pkg)),
        packages: bundle.packageIds.map((pkg) => {
          const item = pkg as unknown as { _id: unknown; name: string };
          return { id: String(item._id), name: item.name };
        }),
        price: bundle.price, originalPrice: bundle.originalPrice ?? null, isPublished: bundle.isPublished,
      })),
      packages: packages.map((pkg) => ({ id: String(pkg._id), name: pkg.name, price: pkg.price })),
    });
  } catch (error) {
    console.error('GET /api/admin/bundles error:', error);
    return NextResponse.json({ error: 'Gagal memuat bundel.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    const body = (await req.json()) as { name?: string; description?: string; packageIds?: string[]; price?: number; originalPrice?: number | null; isPublished?: boolean };
    const name = body.name?.trim();
    const packageIds = [...new Set(body.packageIds ?? [])];
    if (!name || packageIds.length < 2) return NextResponse.json({ error: 'Nama bundel dan minimal dua paket wajib dipilih.' }, { status: 400 });
    await connectToDatabase();
    const count = await TryoutPackage.countDocuments({ _id: { $in: packageIds } });
    if (count !== packageIds.length) return NextResponse.json({ error: 'Satu atau lebih paket tidak ditemukan.' }, { status: 400 });
    const bundle = await PackageBundle.create({ name, description: body.description?.trim() ?? '', packageIds, price: Math.max(0, Number(body.price ?? 0)), originalPrice: body.originalPrice && Number(body.originalPrice) > 0 ? Number(body.originalPrice) : null, isPublished: body.isPublished ?? true });
    return NextResponse.json({ bundle: { id: String(bundle._id) } });
  } catch (error) {
    if (error instanceof Error && error.name === 'MongoServerError') return NextResponse.json({ error: 'Nama bundel sudah digunakan.' }, { status: 409 });
    console.error('POST /api/admin/bundles error:', error);
    return NextResponse.json({ error: 'Gagal membuat bundel.' }, { status: 500 });
  }
}
