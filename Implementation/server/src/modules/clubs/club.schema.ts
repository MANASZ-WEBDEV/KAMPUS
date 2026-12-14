import { z } from 'zod';

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

// ── Admin: Create & Update Club ──────────────────────────────────────────────

export const createClubSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(20).toUpperCase(),
  departmentId: objectIdString,
  facultyCoordinatorId: objectIdString,
  description: z.string().trim().max(500).optional(),
});

export type CreateClubBody = z.infer<typeof createClubSchema>;

export const updateClubSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  departmentId: objectIdString.optional(),
  facultyCoordinatorId: objectIdString.optional(),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
});

export type UpdateClubBody = z.infer<typeof updateClubSchema>;

// ── Student: Join Club + Position ────────────────────────────────────────────

export const joinClubSchema = z.object({
  position: z.string().trim().min(2).max(80),
  session: z.string().trim().max(20).optional(),
});

export type JoinClubBody = z.infer<typeof joinClubSchema>;

// ── Faculty Coordinator: Verify / Reject Membership ──────────────────────────

export const verifyMembershipSchema = z
  .object({
    verdict: z.enum(['verified', 'rejected']),
    reason: z.string().trim().max(500).optional(),
  })
  .refine(
    (data) => data.verdict === 'verified' || (!!data.reason && data.reason.length > 0),
    { message: 'Rejection reason is required when rejecting a club membership.', path: ['reason'] },
  );

export type VerifyMembershipBody = z.infer<typeof verifyMembershipSchema>;
