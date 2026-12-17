import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { ensureStoreSettingsSeeded } from '@/lib/seedDatabase';
import { TryoutPackage } from '@/models/TryoutPackage';
import { Order } from '@/models/Order';
import { UserAccess } from '@/models/UserAccess';
import { StoreSettings } from '@/models/StoreSettings';
import { calculateAccessExpiry, isAccessCurrentlyValid } from '@/lib/access';
import { PackageBundle } from '@/models/PackageBundle';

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
        isBundle: Boolean(o.bundleId),
        includedPackageIds: (o.includedPackageIds?.length ? o.includedPackageIds : [o.packageId]).map(String),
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

    const body = (await req.json()) as { packageId?: string; bundleId?: string };
    if (!body.packageId && !body.bundleId) {
      return NextResponse.json({ error: 'packageId atau bundleId wajib disertakan.' }, { status: 400 });
    }

    await connectToDatabase();
    await ensureStoreSettingsSeeded();

    const bundle = body.bundleId ? await PackageBundle.findOne({ _id: body.bundleId, isPublished: true }).lean() : null;
    if (body.bundleId && !bundle) return NextResponse.json({ error: 'Bundel tidak ditemukan.' }, { status: 404 });
    const productPackageIds: string[] = bundle ? bundle.packageIds.map(String) : [body.packageId as string];
    const productPackages = await TryoutPackage.find({ _id: { $in: productPackageIds }, isPublished: true }).sort({ sortOrder: 1 }).lean();
    if (productPackages.length !== productPackageIds.length || productPackages.length === 0) {
      return NextResponse.json({ error: 'Paket tryout tidak ditemukan atau tidak dipublikasikan.' }, { status: 404 });
    }
    const pkg = productPackages[0];
    const productName = bundle?.name ?? pkg.name;
    const price = bundle?.price ?? pkg.price;

    // Jika paket gratis, langsung aktifkan akses tanpa checkout pending
    if (price === 0) {
      const grantedAt = new Date();
      await Promise.all(productPackages.map((productPackage) => UserAccess.findOneAndUpdate(
        { userEmail: currentUser.email, packageId: productPackage._id },
        { $set: { userId: currentUser.id, status: 'active', grantedBy: 'system-free-package', grantedAt, expiresAt: calculateAccessExpiry(grantedAt) } },
        { upsert: true, new: true }
      )));
      return NextResponse.json({ freeActivated: true, packageId: String(pkg._id), isBundle: Boolean(bundle) });
    }

    const currentAccess = await UserAccess.find({ userEmail: currentUser.email, packageId: { $in: productPackages.map((item) => item._id) }, status: 'active' }).lean();
    const existingAccess = productPackages.every((productPackage) => currentAccess.some((access) => String(access.packageId) === String(productPackage._id) && isAccessCurrentlyValid(access)));

    if (existingAccess) {
      return NextResponse.json(
        { error: 'Anda sudah memiliki akses aktif untuk semua paket ini.', alreadyOwned: true },
        { status: 409 }
      );
    }

    // Cek apakah sudah ada order pending untuk paket yang sama
    let order = bundle
      ? await Order.findOne({ userEmail: currentUser.email, bundleId: bundle._id, status: 'pending' })
      : await Order.findOne({ userEmail: currentUser.email, packageId: pkg._id, status: 'pending' });

    if (!order) {
      order = await Order.create({
        orderCode: generateOrderCode(),
        userId: currentUser.id,
        userEmail: currentUser.email,
        userName: currentUser.name,
        packageId: pkg._id,
        packageName: productName,
        bundleId: bundle?._id,
        includedPackageIds: productPackages.map((item) => item._id),
        amount: price,
        status: 'pending',
        paymentMethod: 'QRIS',
      });
    } else if (order.amount !== price) {
      // Sinkronkan harga jika admin baru memperbarui harga
      order.amount = price;
      await order.save();
    }

    const settings = await StoreSettings.findOne({ key: 'default' }).lean();

    return NextResponse.json({
      order: {
        id: String(order._id),
        orderCode: order.orderCode,
        packageId: String(order.packageId),
        packageName: order.packageName,
        isBundle: Boolean(bundle),
        includedPackageIds: productPackages.map((item) => String(item._id)),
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
