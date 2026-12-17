import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { PackageBundle } from '@/models/PackageBundle';
import { TryoutPackage } from '@/models/TryoutPackage';

export async function PATCH(req: NextRequest, context: { params: Promise<{ bundleId: string }> }) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    const { bundleId } = await context.params;
    const body = (await req.json()) as { name?: string; description?: string; packageIds?: string[]; price?: number; originalPrice?: number | null; isPublished?: boolean };
    await connectToDatabase();
    const bundle = await PackageBundle.findById(bundleId);
    if (!bundle) return NextResponse.json({ error: 'Bundel tidak ditemukan.' }, { status: 404 });
    if (typeof body.name === 'string' && body.name.trim()) bundle.name = body.name.trim();
    if (typeof body.description === 'string') bundle.description = body.description.trim();
    if (body.packageIds) {
      const packageIds = [...new Set(body.packageIds)];
      if (packageIds.length < 2 || (await TryoutPackage.countDocuments({ _id: { $in: packageIds } })) !== packageIds.length) {
        return NextResponse.json({ error: 'Pilih minimal dua paket yang valid.' }, { status: 400 });
      }
      bundle.packageIds = packageIds as never;
    }
    if (body.price !== undefined) bundle.price = Math.max(0, Number(body.price));
    if (body.originalPrice !== undefined) bundle.originalPrice = body.originalPrice && Number(body.originalPrice) > 0 ? Number(body.originalPrice) : null;
    if (typeof body.isPublished === 'boolean') bundle.isPublished = body.isPublished;
    await bundle.save();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PATCH /api/admin/bundles error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui bundel.' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ bundleId: string }> }) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    const { bundleId } = await context.params;
    await connectToDatabase();
    await PackageBundle.findByIdAndDelete(bundleId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/admin/bundles error:', error);
    return NextResponse.json({ error: 'Gagal menghapus bundel.' }, { status: 500 });
  }
}
