import { Schema, model, type Types } from 'mongoose';

// ── Interface ────────────────────────────────────────────────────────────────

export interface IClub {
  _id: Types.ObjectId;
  name: string;
  code: string;
  department: Types.ObjectId;           // ref → Dept
  facultyCoordinatorId: Types.ObjectId; // ref → User (main faculty who verifies members & events)
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ───────────────────────────────────────────────────────────────────

const clubSchema = new Schema<IClub>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 20,
    },
    department: {
      type: Schema.Types.ObjectId,
      ref: 'Dept',
      required: true,
      index: true,
    },
    facultyCoordinatorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: undefined,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true },
);

// ── Indexes ──────────────────────────────────────────────────────────────────

clubSchema.index({ isActive: 1, name: 1 });

// ── Model ────────────────────────────────────────────────────────────────────

export const Club = model<IClub>('Club', clubSchema);
