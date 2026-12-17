import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { CompletionType, EvaluatedQuestionDetail, ExamStatistics } from '@/types/exam';

export interface IExamAttempt extends Document {
  sessionId: string;
  userId: Types.ObjectId;
  userEmail: string;
  participantName: string;
  packageId: Types.ObjectId;
  packageName: string;
  startTime: number;
  submittedAt: number;
  durationUsedSeconds: number;
  completionType: CompletionType;
  scoreTWK: number;
  scoreTIU: number;
  scoreTKP: number;
  totalScore: number;
  isPassed?: boolean;
  passThresholds?: { TWK: number; TIU: number; TKP: number };
  actualMaxTKP: number;
  actualMaxTotal: number;
  isTkpDistributionFullyStandard: boolean;
  tkpNeedsReviewCount: number;
  stats: ExamStatistics;
  details: EvaluatedQuestionDetail[];
  createdAt: Date;
  updatedAt: Date;
}

const ExamAttemptSchema = new Schema<IExamAttempt>(
  {
    sessionId: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    participantName: { type: String, required: true },
    packageId: { type: Schema.Types.ObjectId, ref: 'TryoutPackage', required: true, index: true },
    packageName: { type: String, required: true },
    startTime: { type: Number, required: true },
    submittedAt: { type: Number, required: true },
    durationUsedSeconds: { type: Number, required: true },
    completionType: { type: String, enum: ['manual', 'auto_submit'], required: true },
    scoreTWK: { type: Number, required: true },
    scoreTIU: { type: Number, required: true },
    scoreTKP: { type: Number, required: true },
    totalScore: { type: Number, required: true },
    isPassed: { type: Boolean },
    passThresholds: { type: Schema.Types.Mixed },
    actualMaxTKP: { type: Number, required: true },
    actualMaxTotal: { type: Number, required: true },
    isTkpDistributionFullyStandard: { type: Boolean, required: true },
    tkpNeedsReviewCount: { type: Number, required: true },
    stats: { type: Schema.Types.Mixed, required: true },
    details: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

export const ExamAttempt: Model<IExamAttempt> =
  mongoose.models.ExamAttempt ||
  mongoose.model<IExamAttempt>('ExamAttempt', ExamAttemptSchema);
