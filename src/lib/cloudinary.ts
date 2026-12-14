import crypto from 'crypto';

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
}

export function getCloudinaryConfig(overrideCloudName?: string | null) {
  const cloudName = (
    overrideCloudName ||
    process.env.CLOUDINARY_CLOUD_NAME ||
    ''
  ).trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();

  return { cloudName, apiKey, apiSecret };
}

/**
 * Mengunggah buffer gambar ke Cloudinary menggunakan Signed Upload REST API (SHA-1 signature).
 */
export async function uploadImageBufferToCloudinary(
  buffer: Buffer,
  mimeType: string,
  options: {
    folder?: string;
    overrideCloudName?: string | null;
  } = {}
): Promise<CloudinaryUploadResult> {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig(options.overrideCloudName);

  if (!cloudName) {
    throw new Error(
      'Cloudinary Cloud Name belum diisi. Silakan isi CLOUDINARY_CLOUD_NAME di .env.local atau atur pada tab Pengaturan Admin.'
    );
  }
  if (!apiKey || !apiSecret) {
    throw new Error(
      'CLOUDINARY_API_KEY atau CLOUDINARY_API_SECRET belum dikonfigurasi pada environment server.'
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = (options.folder || 'ayocpns/soal').trim();

  // Parameter yang ditandatangani diurutkan alfabetis: folder, timestamp
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  const base64DataUri = `data:${mimeType};base64,${buffer.toString('base64')}`;

  const formBody = new URLSearchParams();
  formBody.append('file', base64DataUri);
  formBody.append('api_key', apiKey);
  formBody.append('timestamp', String(timestamp));
  formBody.append('folder', folder);
  formBody.append('signature', signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formBody.toString(),
    }
  );

  const data = (await response.json()) as {
    secure_url?: string;
    public_id?: string;
    width?: number;
    height?: number;
    error?: { message?: string };
  };

  if (!response.ok || !data.secure_url) {
    throw new Error(
      data.error?.message || `Gagal mengunggah gambar ke Cloudinary (${response.status}).`
    );
  }

  return {
    url: data.secure_url,
    publicId: data.public_id || '',
    width: data.width,
    height: data.height,
  };
}
