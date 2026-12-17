import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IUserAccess extends Document {
  userEmail: string;
  userId?: Types.ObjectId;
  packageId: Types.ObjectId;
  status: 'active' | 'revoked';
  grantedBy: string;
  orderId?: Types.ObjectId;
  grantedAt: Date;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserAccessSchema = new Schema<IUserAccess>(
  {
    userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    packageId: { type: Schema.Types.ObjectId, ref: 'TryoutPackage', required: true, index: true },
    status: { type: String, enum: ['active', 'revoked'], default: 'active' },
    grantedBy: { type: String, required: true, trim: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
    grantedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

UserAccessSchema.index({ userEmail: 1, packageId: 1 }, { unique: true });

export const UserAccess: Model<IUserAccess> =
  mongoose.models.UserAccess || mongoose.model<IUserAccess>('UserAccess', UserAccessSchema);
