import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { QuestionCategory } from '@/types/exam';

export interface IQuestion extends Document {
  packageId: Types.ObjectId;
  nomor: number;
  kategori: QuestionCategory;
  soal: string;
  soal_image: string;
  opsi_A: string;
  opsi_B: string;
  opsi_C: string;
  opsi_D: string;
  opsi_E: string;
  gambar_A: string;
  gambar_B: string;
  gambar_C: string;
  gambar_D: string;
  gambar_E: string;
  kunci_jawaban: string;
  skor_A: number;
  skor_B: number;
  skor_C: number;
  skor_D: number;
  skor_E: number;
  penjelasan: string;
  status_validasi_tkp: string;
  createdAt: Date;
  updatedAt: Date;
}

const QuestionSchema = new Schema<IQuestion>(
  {
    packageId: { type: Schema.Types.ObjectId, ref: 'TryoutPackage', required: true, index: true },
    nomor: { type: Number, required: true },
    kategori: { type: String, enum: ['TWK', 'TIU', 'TKP'], required: true, index: true },
    soal: { type: String, default: '' },
    soal_image: { type: String, default: '' },
    opsi_A: { type: String, default: '' },
    opsi_B: { type: String, default: '' },
    opsi_C: { type: String, default: '' },
    opsi_D: { type: String, default: '' },
    opsi_E: { type: String, default: '' },
    gambar_A: { type: String, default: '' },
    gambar_B: { type: String, default: '' },
    gambar_C: { type: String, default: '' },
    gambar_D: { type: String, default: '' },
    gambar_E: { type: String, default: '' },
    kunci_jawaban: { type: String, default: '' },
    skor_A: { type: Number, required: true, default: 0 },
    skor_B: { type: Number, required: true, default: 0 },
    skor_C: { type: Number, required: true, default: 0 },
    skor_D: { type: Number, required: true, default: 0 },
    skor_E: { type: Number, required: true, default: 0 },
    penjelasan: { type: String, default: '' },
    status_validasi_tkp: { type: String, default: 'tidak_berlaku' },
  },
  { timestamps: true }
);

QuestionSchema.index({ packageId: 1, nomor: 1 });

export const Question: Model<IQuestion> =
  mongoose.models.Question || mongoose.model<IQuestion>('Question', QuestionSchema);
