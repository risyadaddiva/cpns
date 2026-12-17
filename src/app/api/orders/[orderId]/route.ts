import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { ensureStoreSettingsSeeded } from '@/lib/seedDatabase';
import { Order } from '@/models/Order';
import { StoreSettings } from '@/models/StoreSettings';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const currentUser = await getCurrentDbUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { orderId } = await context.params;
    await connectToDatabase();
    await ensureStoreSettingsSeeded();

    const order = await Order.findById(orderId).lean();
    if (!order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    if (order.userEmail !== currentUser.email && currentUser.role !== 'admin') {
      return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
    }

    const settings = await StoreSettings.findOne({ key: 'default' }).lean();

    return NextResponse.json({
      order: {
        id: String(order._id),
        orderCode: order.orderCode,
        packageId: String(order.packageId),
        packageName: order.packageName,
        isBundle: Boolean(order.bundleId),
        includedPackageIds: (order.includedPackageIds?.length ? order.includedPackageIds : [order.packageId]).map(String),
        amount: order.amount,
        status: order.status,
        userName: order.userName,
        userEmail: order.userEmail,
        createdAt: order.createdAt,
        approvedAt: order.approvedAt ?? null,
      },
      settings: settings
        ? {
            storeName: settings.storeName,
            whatsappNumber: settings.whatsappNumber,
            qrisMerchantName: settings.qrisMerchantName,
            qrisImageUrl: settings.qrisImageUrl,
            paymentInstructions: settings.paymentInstructions,
          }
        : null,
    });
  } catch (err) {
    console.error('GET /api/orders/[orderId] error:', err);
    return NextResponse.json({ error: 'Gagal memuat detail checkout.' }, { status: 500 });
  }
}
