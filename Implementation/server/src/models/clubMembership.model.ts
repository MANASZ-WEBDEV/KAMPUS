import { Schema, model, type Types } from 'mongoose';

// ── Type Unions ───────────────────────────────────────────────────────────────

export type ClubMembershipStatus = 'pending' | 'verified' | 'rejected';

// ── Interface ────────────────────────────────────────────────────────────────

export interface IClubMembership {
  _id: Types.ObjectId;
  studentId: Types.ObjectId;        // ref → User
  clubId: Types.ObjectId;           // ref → Club
  position: string;                 // e.g. 'Member', 'Technical Lead', 'President'
  session?: string;                 // e.g. '2026-27'
  status: ClubMembershipStatus;
  verifiedBy?: Types.ObjectId;      // ref → User (faculty coordinator)
  verifiedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ───────────────────────────────────────────────────────────────────

const clubMembershipSchema = new Schema<IClubMembership>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    clubId: {
      type: Schema.Types.ObjectId,
      ref: 'Club',
      required: true,
      index: true,
    },
    position: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    session: {
      type: String,
      trim: true,
      maxlength: 20,
      default: undefined,
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      index: true,
    },
    verifiedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: undefined,
    },
    verifiedAt: {
      type: Date,
      default: undefined,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: undefined,
    },
  },
  { timestamps: true },
);

// ── Indexes ──────────────────────────────────────────────────────────────────

// Student can join multiple clubs and hold distinct positions, but cannot duplicate the same club+position
clubMembershipSchema.index({ studentId: 1, clubId: 1, position: 1 }, { unique: true });

// Faculty coordinator verification queue
clubMembershipSchema.index({ clubId: 1, status: 1, createdAt: -1 });

// Fast lookup of a student's verified clubs
clubMembershipSchema.index({ studentId: 1, status: 1 });

// ── Model ────────────────────────────────────────────────────────────────────

export const ClubMembership = model<IClubMembership>('ClubMembership', clubMembershipSchema);
