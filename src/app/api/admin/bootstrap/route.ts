import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getServerAuthSession } from '@/lib/auth';
import { User } from '@/models/User';

export async function GET() {
  try {
    await connectToDatabase();
    const adminCount = await User.countDocuments({ role: 'admin' });
    return NextResponse.json({ hasAdmin: adminCount > 0 });
  } catch (err) {
    console.error('GET /api/admin/bootstrap error:', err);
    return NextResponse.json({ error: 'Gagal memeriksa status admin.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Silakan login dengan Google terlebih dahulu.' }, { status: 401 });
    }

    await connectToDatabase();
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount > 0) {
      return NextResponse.json(
        { error: 'Admin sudah terdaftar. Hubungi admin yang ada atau atur ADMIN_EMAILS.' },
        { status: 403 }
      );
    }

    const body = (await req.json()) as { setupKey?: string };
    const expectedKey = process.env.ADMIN_SETUP_KEY || 'CPNS-ADMIN-2026';

    if (!body.setupKey || body.setupKey.trim() !== expectedKey) {
      return NextResponse.json({ error: 'Kode aktivasi admin tidak valid.' }, { status: 403 });
    }

    const email = session.user.email.toLowerCase();
    const updated = await User.findOneAndUpdate(
      { email },
      { $set: { role: 'admin' } },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: 'Akun user tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Akun ${email} berhasil diaktifkan sebagai Admin.`,
    });
  } catch (err) {
    console.error('POST /api/admin/bootstrap error:', err);
    return NextResponse.json({ error: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
