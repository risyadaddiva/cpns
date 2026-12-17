import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type OrderStatus = 'pending' | 'approved' | 'rejected';

export interface IOrder extends Document {
  orderCode: string;
  userId: Types.ObjectId;
  userEmail: string;
  userName: string;
  packageId: Types.ObjectId;
  packageName: string;
  bundleId?: Types.ObjectId;
  includedPackageIds?: Types.ObjectId[];
  amount: number;
  status: OrderStatus;
  paymentMethod: string;
  notes?: string;
  approvedBy?: string;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    orderCode: { type: String, required: true, unique: true, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    userName: { type: String, required: true, trim: true },
    packageId: { type: Schema.Types.ObjectId, ref: 'TryoutPackage', required: true, index: true },
    packageName: { type: String, required: true, trim: true },
    bundleId: { type: Schema.Types.ObjectId, ref: 'PackageBundle', index: true },
    includedPackageIds: [{ type: Schema.Types.ObjectId, ref: 'TryoutPackage' }],
    amount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    paymentMethod: { type: String, default: 'QRIS' },
    notes: { type: String, default: '' },
    approvedBy: { type: String, default: '' },
    approvedAt: { type: Date },
  },
  { timestamps: true }
);

export const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>('Order', OrderSchema);
