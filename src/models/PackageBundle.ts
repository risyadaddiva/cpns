import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IPackageBundle extends Document {
  name: string;
  description: string;
  packageIds: Types.ObjectId[];
  price: number;
  originalPrice?: number | null;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PackageBundleSchema = new Schema<IPackageBundle>(
  {
    name: { type: String, required: true, trim: true, unique: true },
    description: { type: String, default: '' },
    packageIds: [{ type: Schema.Types.ObjectId, ref: 'TryoutPackage', required: true }],
    price: { type: Number, required: true, min: 0, default: 0 },
    originalPrice: { type: Number, default: null },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const PackageBundle: Model<IPackageBundle> =
  mongoose.models.PackageBundle || mongoose.model<IPackageBundle>('PackageBundle', PackageBundleSchema);
