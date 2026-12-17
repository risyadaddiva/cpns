import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { UserAccess } from '@/models/UserAccess';
import { User } from '@/models/User';
import { TryoutPackage } from '@/models/TryoutPackage';
import { Order } from '@/models/Order';
import { calculateAccessExpiry, getAccessExpiry, isAccessCurrentlyValid } from '@/lib/access';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    await connectToDatabase();
    const [accessList, users, packages] = await Promise.all([
      UserAccess.find()
        .populate('packageId', 'name price')
        .sort({ grantedAt: -1 })
        .lean(),
      User.find().select('email name role lastLoginAt').sort({ lastLoginAt: -1 }).lean(),
      TryoutPackage.find().select('_id name price').sort({ sortOrder: 1 }).lean(),
    ]);

    return NextResponse.json({
      accessList: accessList.map((a) => {
        const pkg = a.packageId as unknown as { _id: unknown; name: string; price: number } | null;
        return {
          id: String(a._id),
          userEmail: a.userEmail,
          packageId: pkg ? String(pkg._id) : String(a.packageId),
          packageName: pkg?.name || 'Paket Dihapus',
          status: a.status,
          grantedBy: a.grantedBy,
          grantedAt: a.grantedAt,
          expiresAt: getAccessExpiry(a),
          isExpired: !isAccessCurrentlyValid(a),
        };
      }),
      users: users.map((u) => ({
        id: String(u._id),
        email: u.email,
        name: u.name,
        role: u.role,
        lastLoginAt: u.lastLoginAt,
      })),
      packages: packages.map((p) => ({
        id: String(p._id),
        name: p.name,
        price: p.price,
      })),
    });
  } catch (err) {
    console.error('GET /api/admin/access error:', err);
    return NextResponse.json({ error: 'Gagal memuat data akses user.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const body = (await req.json()) as {
      userEmail?: string;
      packageId?: string;
    };

    const userEmail = (body.userEmail || '').trim().toLowerCase();
    const packageId = body.packageId || '';

    if (!userEmail || !userEmail.includes('@') || !packageId) {
      return NextResponse.json(
        { error: 'Email user yang valid dan paket soal wajib diisi.' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const [pkg, targetUser] = await Promise.all([
      TryoutPackage.findById(packageId).lean(),
      User.findOne({ email: userEmail }).lean(),
    ]);

    if (!pkg) {
      return NextResponse.json({ error: 'Paket tidak ditemukan.' }, { status: 404 });
    }

    const grantedAt = new Date();
    const access = await UserAccess.findOneAndUpdate(
      { userEmail, packageId: pkg._id },
      {
        $set: {
          userId: targetUser?._id,
          status: 'active',
          grantedBy: admin.email,
          grantedAt,
          expiresAt: calculateAccessExpiry(grantedAt),
        },
      },
      { upsert: true, new: true }
    );

    // Jika ada order pending user untuk paket ini, sekalian tandai approved
    await Order.updateMany(
      { userEmail, packageId: pkg._id, status: 'pending' },
      {
        $set: {
          status: 'approved',
          approvedBy: admin.email,
          approvedAt: new Date(),
        },
      }
    );

    return NextResponse.json({
      success: true,
      accessId: String(access._id),
    });
  } catch (err) {
    console.error('POST /api/admin/access error:', err);
    return NextResponse.json({ error: 'Gagal memberikan akses user.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const accessId = searchParams.get('id');
    if (!accessId) {
      return NextResponse.json({ error: 'Parameter id wajib diisi.' }, { status: 400 });
    }

    await connectToDatabase();
    await UserAccess.findByIdAndDelete(accessId);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/admin/access error:', err);
    return NextResponse.json({ error: 'Gagal mencabut akses user.' }, { status: 500 });
  }
}
