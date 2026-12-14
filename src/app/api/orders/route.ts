import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { ensureStoreSettingsSeeded } from '@/lib/seedDatabase';
import { TryoutPackage } from '@/models/TryoutPackage';
import { Order } from '@/models/Order';
import { UserAccess } from '@/models/UserAccess';
import { StoreSettings } from '@/models/StoreSettings';

export const dynamic = 'force-dynamic';

function generateOrderCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `CPNS-${yy}${mm}${dd}-${rand}`;
}

export async function GET() {
  try {
    const currentUser = await getCurrentDbUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    const orders = await Order.find({ userEmail: currentUser.email })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      orders: orders.map((o) => ({
        id: String(o._id),
        orderCode: o.orderCode,
        packageId: String(o.packageId),
        packageName: o.packageName,
        amount: o.amount,
        status: o.status,
        createdAt: o.createdAt,
        approvedAt: o.approvedAt ?? null,
      })),
    });
  } catch (err) {
    console.error('GET /api/orders error:', err);
    return NextResponse.json({ error: 'Gagal memuat riwayat pesanan.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getCurrentDbUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Silakan login dengan akun Google terlebih dahulu.' },
        { status: 401 }
      );
    }

    const body = (await req.json()) as { packageId?: string };
    if (!body.packageId) {
      return NextResponse.json({ error: 'packageId wajib disertakan.' }, { status: 400 });
    }

    await connectToDatabase();
    await ensureStoreSettingsSeeded();

    const pkg = await TryoutPackage.findById(body.packageId).lean();
    if (!pkg || !pkg.isPublished) {
      return NextResponse.json({ error: 'Paket tryout tidak ditemukan.' }, { status: 404 });
    }

    // Jika paket gratis, langsung aktifkan akses tanpa checkout pending
    if (pkg.price === 0) {
      await UserAccess.findOneAndUpdate(
        { userEmail: currentUser.email, packageId: pkg._id },
        {
          $set: {
            userId: currentUser.id,
            status: 'active',
            grantedBy: 'system-free-package',
            grantedAt: new Date(),
          },
        },
        { upsert: true, new: true }
      );
      return NextResponse.json({ freeActivated: true, packageId: String(pkg._id) });
    }

    const existingAccess = await UserAccess.findOne({
      userEmail: currentUser.email,
      packageId: pkg._id,
      status: 'active',
    }).lean();

    if (existingAccess) {
      return NextResponse.json(
        { error: 'Anda sudah memiliki akses aktif untuk paket ini.', alreadyOwned: true },
        { status: 409 }
      );
    }

    // Cek apakah sudah ada order pending untuk paket yang sama
    let order = await Order.findOne({
      userEmail: currentUser.email,
      packageId: pkg._id,
      status: 'pending',
    });

    if (!order) {
      order = await Order.create({
        orderCode: generateOrderCode(),
        userId: currentUser.id,
        userEmail: currentUser.email,
        userName: currentUser.name,
        packageId: pkg._id,
        packageName: pkg.name,
        amount: pkg.price,
        status: 'pending',
        paymentMethod: 'QRIS',
      });
    } else if (order.amount !== pkg.price) {
      // Sinkronkan harga jika admin baru memperbarui harga
      order.amount = pkg.price;
      await order.save();
    }

    const settings = await StoreSettings.findOne({ key: 'default' }).lean();

    return NextResponse.json({
      order: {
        id: String(order._id),
        orderCode: order.orderCode,
        packageId: String(order.packageId),
        packageName: order.packageName,
        amount: order.amount,
        status: order.status,
        userName: order.userName,
        userEmail: order.userEmail,
        createdAt: order.createdAt,
      },
      settings,
    });
  } catch (err) {
    console.error('POST /api/orders error:', err);
    return NextResponse.json({ error: 'Gagal membuat checkout pesanan.' }, { status: 500 });
  }
}
