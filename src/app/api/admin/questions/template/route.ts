import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { getCurrentDbUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const admin = await getCurrentDbUser();
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Khusus Admin' }, { status: 403 });
    }

    const sampleRows = [
      {
        no: 1,
        kategori: 'TWK',
        Soal: 'Contoh soal TWK: Pancasila disahkan sebagai dasar negara pada tanggal...',
        Pilihan_A: '1 Juni 1945',
        Pilihan_B: '22 Juni 1945',
        Pilihan_C: '17 Agustus 1945',
        Pilihan_D: '18 Agustus 1945',
        Pilihan_E: '27 Agustus 1945',
        'POIN A': 0,
        'POIN B': 0,
        'POIN C': 0,
        'POIN D': 5,
        'POIN E': 0,
        penjelasan: 'Jawaban benar: D. PPKI mengesahkan UUD 1945 dan Pancasila pada 18 Agustus 1945.',
      },
      {
        no: 31,
        kategori: 'TIU',
        Soal: 'Contoh soal TIU: Hasil dari 15% dari 240 adalah...',
        Pilihan_A: '30',
        Pilihan_B: '32',
        Pilihan_C: '36',
        Pilihan_D: '40',
        Pilihan_E: '42',
        'POIN A': 0,
        'POIN B': 0,
        'POIN C': 5,
        'POIN D': 0,
        'POIN E': 0,
        penjelasan: 'Jawaban benar: C. 15% x 240 = 0,15 x 240 = 36.',
      },
      {
        no: 66,
        kategori: 'TKP',
        Soal: 'Contoh soal TKP: Warga senior kebingungan mengisi formulir digital di loket pelayanan. Sikap Anda...',
        Pilihan_A: 'Memintanya bertanya ke antrean lain',
        Pilihan_B: 'Menyuruhnya membaca papan petunjuk',
        Pilihan_C: 'Mendampinginya dengan ramah dan membimbing hingga selesai',
        Pilihan_D: 'Memintanya pulang membawa anak',
        Pilihan_E: 'Mengisikan tanpa menjelaskan',
        'POIN A': 2,
        'POIN B': 1,
        'POIN C': 5,
        'POIN D': 3,
        'POIN E': 4,
        penjelasan: 'Poin tertinggi: C (5). Pelayanan publik yang ramah dan solutif.',
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Soal');
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="Template_Paket_Soal_CPNS.xlsx"',
      },
    });
  } catch (err) {
    console.error('GET /api/admin/questions/template error:', err);
    return NextResponse.json({ error: 'Gagal membuat template Excel.' }, { status: 500 });
  }
}
