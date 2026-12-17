import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { Order } from '@/models/Order';
import { UserAccess } from '@/models/UserAccess';
import { calculateAccessExpiry } from '@/lib/access';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const { orderId } = await context.params;
    const body = (await req.json()) as {
      action?: 'approve' | 'reject';
      notes?: string;
    };

    if (body.action !== 'approve' && body.action !== 'reject') {
      return NextResponse.json({ error: 'Action harus approve atau reject.' }, { status: 400 });
    }

    await connectToDatabase();
    const order = await Order.findById(orderId);
    if (!order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    if (body.action === 'approve') {
      order.status = 'approved';
      order.approvedBy = admin.email;
      order.approvedAt = new Date();
      if (typeof body.notes === 'string') {
        order.notes = body.notes.trim();
      }
      await order.save();

      const grantedAt = new Date();
      const packageIds = order.includedPackageIds?.length ? order.includedPackageIds : [order.packageId];
      await Promise.all(packageIds.map((packageId) => UserAccess.findOneAndUpdate(
        { userEmail: order.userEmail.toLowerCase(), packageId },
        { $set: { userId: order.userId, status: 'active', grantedBy: admin.email, orderId: order._id, grantedAt, expiresAt: calculateAccessExpiry(grantedAt) } },
        { upsert: true, new: true }
      )));
    } else {
      order.status = 'rejected';
      order.approvedBy = admin.email;
      order.approvedAt = new Date();
      if (typeof body.notes === 'string') {
        order.notes = body.notes.trim();
      }
      await order.save();
    }

    return NextResponse.json({
      success: true,
      order: {
        id: String(order._id),
        status: order.status,
        approvedBy: order.approvedBy,
        approvedAt: order.approvedAt,
      },
    });
  } catch (err) {
    console.error('PATCH /api/admin/orders/[orderId] error:', err);
    return NextResponse.json({ error: 'Gagal memproses pesanan.' }, { status: 500 });
  }
}
