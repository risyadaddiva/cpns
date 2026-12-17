import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { Order } from '@/models/Order';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get('status');

    await connectToDatabase();
    const filter: Record<string, unknown> = {};
    if (
      statusFilter === 'pending' ||
      statusFilter === 'approved' ||
      statusFilter === 'rejected'
    ) {
      filter.status = statusFilter;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();

    return NextResponse.json({
      orders: orders.map((o) => ({
        id: String(o._id),
        orderCode: o.orderCode,
        userId: String(o.userId),
        userEmail: o.userEmail,
        userName: o.userName,
        packageId: String(o.packageId),
        packageName: o.packageName,
        isBundle: Boolean(o.bundleId),
        includedPackageIds: (o.includedPackageIds?.length ? o.includedPackageIds : [o.packageId]).map(String),
        amount: o.amount,
        status: o.status,
        notes: o.notes || '',
        approvedBy: o.approvedBy || '',
        approvedAt: o.approvedAt ?? null,
        createdAt: o.createdAt,
      })),
    });
  } catch (err) {
    console.error('GET /api/admin/orders error:', err);
    return NextResponse.json({ error: 'Gagal memuat daftar pesanan.' }, { status: 500 });
  }
}
