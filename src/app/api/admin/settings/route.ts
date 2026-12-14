import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { ensureStoreSettingsSeeded } from '@/lib/seedDatabase';
import { StoreSettings } from '@/models/StoreSettings';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    await connectToDatabase();
    await ensureStoreSettingsSeeded();
    const settings = await StoreSettings.findOne({ key: 'default' }).lean();

    return NextResponse.json({
      settings,
      envCloudinaryConfigured: Boolean(process.env.CLOUDINARY_CLOUD_NAME?.trim()),
    });
  } catch (err) {
    console.error('GET /api/admin/settings error:', err);
    return NextResponse.json({ error: 'Gagal memuat pengaturan toko.' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const body = (await req.json()) as {
      storeName?: string;
      whatsappNumber?: string;
      qrisMerchantName?: string;
      qrisImageUrl?: string;
      paymentInstructions?: string;
      cloudinaryCloudName?: string;
    };

    await connectToDatabase();
    await ensureStoreSettingsSeeded();

    const cleanedWa = (body.whatsappNumber || '').replace(/[^0-9]/g, '');
    const normalizedWa = cleanedWa.startsWith('0')
      ? `62${cleanedWa.slice(1)}`
      : cleanedWa || '6281234567890';

    const updated = await StoreSettings.findOneAndUpdate(
      { key: 'default' },
      {
        $set: {
          storeName: (body.storeName || 'AyoCPNS — Tryout CAT SKD').trim(),
          whatsappNumber: normalizedWa,
          qrisMerchantName: (body.qrisMerchantName || 'AyoCPNS Official Store').trim(),
          qrisImageUrl: (body.qrisImageUrl || '').trim(),
          paymentInstructions: (body.paymentInstructions || '').trim(),
          cloudinaryCloudName: (body.cloudinaryCloudName || '').trim(),
        },
      },
      { new: true, upsert: true }
    ).lean();

    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error('PUT /api/admin/settings error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan pengaturan pembayaran.' }, { status: 500 });
  }
}
