import { NextResponse } from 'next/server';
import { getCurrentDbUser } from '@/lib/auth';
import { seedInitialPackagesFromExcel } from '@/lib/seedDatabase';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const result = await seedInitialPackagesFromExcel(false);
    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (err) {
    console.error('POST /api/admin/seed error:', err);
    return NextResponse.json({ error: 'Gagal melakukan seed Excel.' }, { status: 500 });
  }
}
