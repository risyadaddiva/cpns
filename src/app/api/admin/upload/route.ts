import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getCurrentDbUser } from '@/lib/auth';
import { StoreSettings } from '@/models/StoreSettings';
import { uploadImageBufferToCloudinary } from '@/lib/cloudinary';

export const dynamic = 'force-dynamic';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string | null) || 'ayocpns/soal';

    if (!file) {
      return NextResponse.json({ error: 'File gambar wajib dipilih.' }, { status: 400 });
    }

    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'Hanya file gambar (PNG, JPG, WEBP, GIF) yang diperbolehkan.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran gambar maksimal 5 MB.' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const settings = await StoreSettings.findOne({ key: 'default' }).lean();

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await uploadImageBufferToCloudinary(buffer, file.type, {
      folder,
      overrideCloudName: settings?.cloudinaryCloudName || undefined,
    });

    return NextResponse.json({
      success: true,
      url: uploaded.url,
      publicId: uploaded.publicId,
    });
  } catch (err) {
    console.error('POST /api/admin/upload error:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Gagal mengunggah gambar ke Cloudinary.',
      },
      { status: 500 }
    );
  }
}
