import mongoose from 'mongoose';
import { Club } from '@/models/club.model';
import { ClubMembership } from '@/models/clubMembership.model';
import { Dept } from '@/models/dept.model';
import { User } from '@/models/user.model';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/shared/errors';
import { sendNotification } from '@/modules/notifications/notification.service';
import type { AuthUser } from '@/shared/types';
import type { CreateClubBody, JoinClubBody, UpdateClubBody, VerifyMembershipBody } from './club.schema';

// ── Shared projection helper for User / People profiles ──────────────────────

export interface VerifiedClubBadge {
  membershipId: string;
  clubId: string;
  clubName: string;
  clubCode: string;
  position: string;
  session?: string;
}

export async function getVerifiedClubsMap(
  userIds: string[],
): Promise<Map<string, VerifiedClubBadge[]>> {
  const result = new Map<string, VerifiedClubBadge[]>();
  if (userIds.length === 0) return result;

  const memberships = await ClubMembership.find({
    studentId: { $in: userIds.map((id) => new mongoose.Types.ObjectId(id)) },
    status: 'verified',
  })
    .populate<{ clubId: { _id: mongoose.Types.ObjectId; name: string; code: string; isActive: boolean } | null }>(
      'clubId',
      'name code isActive',
    )
    .sort({ createdAt: 1 })
    .lean();

  for (const m of memberships) {
    if (!m.clubId || !m.clubId.isActive) continue;
    const uid = m.studentId.toString();
    const list = result.get(uid) ?? [];
    list.push({
      membershipId: m._id.toString(),
      clubId: m.clubId._id.toString(),
      clubName: m.clubId.name,
      clubCode: m.clubId.code,
      position: m.position,
      session: m.session,
    });
    result.set(uid, list);
  }

  return result;
}

// ── List Active Clubs ────────────────────────────────────────────────────────

export async function listClubs(includeInactive = false) {
  const filter = includeInactive ? {} : { isActive: true };
  const clubs = await Club.find(filter)
    .populate('department', 'code name')
    .populate('facultyCoordinatorId', 'name role')
    .sort({ name: 1 })
    .lean();

  return clubs.map((c) => ({
    id: c._id.toString(),
    name: c.name,
    code: c.code,
    department: c.department,
    facultyCoordinator: c.facultyCoordinatorId,
    description: c.description,
    isActive: c.isActive,
    createdAt: c.createdAt,
  }));
}

// ── Admin: Create Club ───────────────────────────────────────────────────────

export async function createClub(body: CreateClubBody) {
  const [dept, coordinator, existingCode] = await Promise.all([
    Dept.findById(body.departmentId).lean(),
    User.findById(body.facultyCoordinatorId).select('role status').lean(),
    Club.exists({ code: body.code.toUpperCase() }),
  ]);

  if (!dept) throw new NotFoundError('Department');
  if (!coordinator || coordinator.status !== 'active') {
    throw new NotFoundError('Faculty coordinator');
  }
  if (!['faculty', 'dept_head', 'admin'].includes(coordinator.role)) {
    throw new ValidationError('Club coordinator must be a faculty, department head, or admin user.');
  }
  if (existingCode) {
    throw new ConflictError(`A club with code "${body.code}" already exists.`);
  }

  const club = await Club.create({
    name: body.name,
    code: body.code,
    department: new mongoose.Types.ObjectId(body.departmentId),
    facultyCoordinatorId: new mongoose.Types.ObjectId(body.facultyCoordinatorId),
    description: body.description,
    isActive: true,
  });

  const populated = await Club.findById(club._id)
    .populate('department', 'code name')
    .populate('facultyCoordinatorId', 'name role')
    .lean();

  return populated;
}

// ── Admin: Update Club ───────────────────────────────────────────────────────

export async function updateClub(clubId: string, body: UpdateClubBody) {
  if (!mongoose.Types.ObjectId.isValid(clubId)) throw new NotFoundError('Club');

  const updates: Record<string, unknown> = {};
  if (body.name !== undefined) updates.name = body.name;
  if (body.description !== undefined) updates.description = body.description;
  if (body.isActive !== undefined) updates.isActive = body.isActive;

  if (body.departmentId !== undefined) {
    const dept = await Dept.findById(body.departmentId).lean();
    if (!dept) throw new NotFoundError('Department');
    updates.department = new mongoose.Types.ObjectId(body.departmentId);
  }

  if (body.facultyCoordinatorId !== undefined) {
    const coordinator = await User.findById(body.facultyCoordinatorId).select('role status').lean();
    if (!coordinator || coordinator.status !== 'active') {
      throw new NotFoundError('Faculty coordinator');
    }
    if (!['faculty', 'dept_head', 'admin'].includes(coordinator.role)) {
      throw new ValidationError('Club coordinator must be a faculty, department head, or admin user.');
    }
    updates.facultyCoordinatorId = new mongoose.Types.ObjectId(body.facultyCoordinatorId);
  }

  const updated = await Club.findByIdAndUpdate(clubId, { $set: updates }, { new: true })
    .populate('department', 'code name')
    .populate('facultyCoordinatorId', 'name role')
    .lean();

  if (!updated) throw new NotFoundError('Club');
  return updated;
}

// ── Student: Request Club Membership + Position ──────────────────────────────

export async function requestMembership(
  actor: AuthUser,
  clubId: string,
  body: JoinClubBody,
) {
  if (!mongoose.Types.ObjectId.isValid(clubId)) throw new NotFoundError('Club');

  const club = await Club.findById(clubId).lean();
  if (!club || !club.isActive) throw new NotFoundError('Club');

  const duplicate = await ClubMembership.findOne({
    studentId: new mongoose.Types.ObjectId(actor.id),
    clubId: club._id,
    position: body.position,
  }).lean();

  if (duplicate) {
    if (duplicate.status === 'rejected') {
      const resubmitted = await ClubMembership.findByIdAndUpdate(
        duplicate._id,
        {
          $set: {
            status: 'pending',
            session: body.session,
            verifiedBy: undefined,
            verifiedAt: undefined,
            rejectionReason: undefined,
          },
        },
        { new: true },
      )
        .populate('clubId', 'name code')
        .lean();

      sendNotification(club.facultyCoordinatorId.toString(), {
        type: 'club_membership_requested',
        membershipId: duplicate._id.toString(),
        clubName: club.name,
        studentName: actor.name,
        position: body.position,
      });

      return resubmitted;
    }
    throw new ConflictError(`You already have a ${duplicate.status} "${body.position}" entry for ${club.name}.`);
  }

  const created = await ClubMembership.create({
    studentId: new mongoose.Types.ObjectId(actor.id),
    clubId: club._id,
    position: body.position,
    session: body.session,
    status: 'pending',
  });

  sendNotification(club.facultyCoordinatorId.toString(), {
    type: 'club_membership_requested',
    membershipId: created._id.toString(),
    clubName: club.name,
    studentName: actor.name,
    position: body.position,
  });

  return ClubMembership.findById(created._id)
    .populate('clubId', 'name code')
    .lean();
}

// ── Student: List Own Club Memberships ───────────────────────────────────────

export async function getMyMemberships(actor: AuthUser) {
  const docs = await ClubMembership.find({
    studentId: new mongoose.Types.ObjectId(actor.id),
  })
    .populate({
      path: 'clubId',
      select: 'name code department facultyCoordinatorId isActive',
      populate: [
        { path: 'department', select: 'code name' },
        { path: 'facultyCoordinatorId', select: 'name' },
      ],
    })
    .populate('verifiedBy', 'name')
    .sort({ createdAt: -1 })
    .lean();

  return docs;
}

// ── Student: Withdraw Pending / Rejected Membership ──────────────────────────

export async function deleteMyMembership(actor: AuthUser, membershipId: string) {
  if (!mongoose.Types.ObjectId.isValid(membershipId)) {
    throw new NotFoundError('Club membership');
  }

  const membership = await ClubMembership.findById(membershipId).lean();
  if (!membership) throw new NotFoundError('Club membership');
  if (membership.studentId.toString() !== actor.id) {
    throw new ForbiddenError('You can only remove your own club membership.');
  }
  if (membership.status === 'verified') {
    throw new ForbiddenError('Verified club memberships cannot be deleted directly.');
  }

  await ClubMembership.deleteOne({ _id: membership._id });
  return { deleted: true, id: membershipId };
}

// ── Faculty Coordinator: Pending Queue ───────────────────────────────────────

export async function getPendingMemberships(actor: AuthUser) {
  const clubFilter =
    actor.role === 'admin'
      ? {}
      : { facultyCoordinatorId: new mongoose.Types.ObjectId(actor.id) };

  const clubs = await Club.find(clubFilter).select('_id').lean();
  const clubIds = clubs.map((c) => c._id);
  if (clubIds.length === 0) return [];

  return ClubMembership.find({
    clubId: { $in: clubIds },
    status: 'pending',
  })
    .populate({
      path: 'studentId',
      select: 'name enrollmentNo year department',
      populate: { path: 'department', select: 'code name' },
    })
    .populate('clubId', 'name code')
    .sort({ createdAt: 1 })
    .lean();
}

// ── Faculty Coordinator: Verify or Reject Membership ─────────────────────────

export async function verifyMembership(
  actor: AuthUser,
  membershipId: string,
  body: VerifyMembershipBody,
) {
  if (!mongoose.Types.ObjectId.isValid(membershipId)) {
    throw new NotFoundError('Club membership');
  }

  const membership = await ClubMembership.findById(membershipId);
  if (!membership) throw new NotFoundError('Club membership');

  const club = await Club.findById(membership.clubId).lean();
  if (!club) throw new NotFoundError('Club');

  if (actor.role !== 'admin' && club.facultyCoordinatorId.toString() !== actor.id) {
    throw new ForbiddenError('Only the assigned faculty coordinator for this club can verify memberships.');
  }

  membership.status = body.verdict;
  membership.verifiedBy = new mongoose.Types.ObjectId(actor.id);
  membership.verifiedAt = new Date();
  membership.rejectionReason = body.verdict === 'rejected' ? body.reason : undefined;
  await membership.save();

  sendNotification(membership.studentId.toString(), {
    type: 'club_membership_update',
    membershipId: membership._id.toString(),
    clubName: club.name,
    position: membership.position,
    status: body.verdict,
    reason: body.reason,
  });

  return ClubMembership.findById(membership._id)
    .populate('clubId', 'name code')
    .populate('verifiedBy', 'name')
    .lean();
}
