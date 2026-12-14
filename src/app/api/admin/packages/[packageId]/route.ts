import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { TryoutPackage } from '@/models/TryoutPackage';
import { Question } from '@/models/Question';
import { UserAccess } from '@/models/UserAccess';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ packageId: string }> }
) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const { packageId } = await context.params;
    const body = (await req.json()) as {
      name?: string;
      description?: string;
      price?: number;
      originalPrice?: number | null;
      durationMinutes?: number;
      isPublished?: boolean;
      sortOrder?: number;
    };

    await connectToDatabase();
    const pkg = await TryoutPackage.findById(packageId);
    if (!pkg) {
      return NextResponse.json({ error: 'Paket tidak ditemukan.' }, { status: 404 });
    }

    if (typeof body.name === 'string' && body.name.trim()) {
      pkg.name = body.name.trim();
      pkg.slug = body.name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }
    if (typeof body.description === 'string') {
      pkg.description = body.description.trim();
    }
    if (body.price !== undefined) {
      pkg.price = Math.max(0, Number(body.price));
    }
    if (body.originalPrice !== undefined) {
      pkg.originalPrice =
        body.originalPrice && Number(body.originalPrice) > 0
          ? Number(body.originalPrice)
          : null;
    }
    if (body.durationMinutes !== undefined) {
      pkg.durationMinutes = Math.max(1, Number(body.durationMinutes));
    }
    if (typeof body.isPublished === 'boolean') {
      pkg.isPublished = body.isPublished;
    }
    if (body.sortOrder !== undefined) {
      pkg.sortOrder = Number(body.sortOrder);
    }

    await pkg.save();

    return NextResponse.json({
      package: {
        id: String(pkg._id),
        name: pkg.name,
        slug: pkg.slug,
        description: pkg.description,
        price: pkg.price,
        originalPrice: pkg.originalPrice ?? null,
        durationMinutes: pkg.durationMinutes,
        isPublished: pkg.isPublished,
        sortOrder: pkg.sortOrder,
      },
    });
  } catch (err) {
    console.error('PATCH /api/admin/packages/[packageId] error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui paket.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ packageId: string }> }
) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const { packageId } = await context.params;
    await connectToDatabase();

    const deleted = await TryoutPackage.findByIdAndDelete(packageId);
    if (!deleted) {
      return NextResponse.json({ error: 'Paket tidak ditemukan.' }, { status: 404 });
    }

    await Promise.all([
      Question.deleteMany({ packageId: deleted._id }),
      UserAccess.deleteMany({ packageId: deleted._id }),
    ]);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/admin/packages/[packageId] error:', err);
    return NextResponse.json({ error: 'Gagal menghapus paket.' }, { status: 500 });
  }
}
