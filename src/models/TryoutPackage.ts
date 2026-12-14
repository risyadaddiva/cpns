import mongoose, { Document, Model, Schema } from 'mongoose';

export interface ITryoutPackage extends Document {
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number | null;
  durationMinutes: number;
  isPublished: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const TryoutPackageSchema = new Schema<ITryoutPackage>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0, default: 25000 },
    originalPrice: { type: Number, default: null },
    durationMinutes: { type: Number, required: true, min: 1, default: 100 },
    isPublished: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 1 },
  },
  { timestamps: true }
);

export const TryoutPackage: Model<ITryoutPackage> =
  mongoose.models.TryoutPackage ||
  mongoose.model<ITryoutPackage>('TryoutPackage', TryoutPackageSchema);
