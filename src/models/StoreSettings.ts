import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IStoreSettings extends Document {
  key: string;
  storeName: string;
  whatsappNumber: string;
  qrisMerchantName: string;
  qrisImageUrl: string;
  paymentInstructions: string;
  cloudinaryCloudName: string;
  updatedAt: Date;
}

const StoreSettingsSchema = new Schema<IStoreSettings>(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    storeName: { type: String, default: 'AyoCPNS — Tryout CAT SKD' },
    whatsappNumber: { type: String, default: '6281234567890' },
    qrisMerchantName: { type: String, default: 'AyoCPNS Official Store' },
    qrisImageUrl: { type: String, default: '' },
    paymentInstructions: {
      type: String,
      default:
        'Scan kode QRIS di atas menggunakan aplikasi e-wallet (GoPay, OVO, DANA, ShopeePay) atau Mobile Banking Anda. Setelah transfer berhasil, klik tombol Konfirmasi ke WhatsApp Admin dan sertakan bukti pembayaran agar paket soal segera diaktifkan.',
    },
    cloudinaryCloudName: { type: String, default: '' },
  },
  { timestamps: true }
);

export const StoreSettings: Model<IStoreSettings> =
  mongoose.models.StoreSettings ||
  mongoose.model<IStoreSettings>('StoreSettings', StoreSettingsSchema);
