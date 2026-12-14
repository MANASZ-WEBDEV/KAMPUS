import { Router } from 'express';
import { requireAuth, requireRole, validate } from '@/shared/middleware';
import {
  createClubSchema,
  joinClubSchema,
  updateClubSchema,
  verifyMembershipSchema,
} from './club.schema';
import * as ctrl from './club.controller';

export const clubsRouter = Router();

// List active clubs (all authenticated users)
clubsRouter.get('/', requireAuth, ctrl.listClubs);

// Admin: create & update clubs + assign main faculty coordinator
clubsRouter.post('/', requireAuth, requireRole(['admin']), validate(createClubSchema), ctrl.createClub);
clubsRouter.patch('/:id', requireAuth, requireRole(['admin']), validate(updateClubSchema), ctrl.updateClub);

// Student: view own club memberships, join club + position, withdraw pending/rejected
clubsRouter.get('/memberships/mine', requireAuth, requireRole(['student']), ctrl.getMyMemberships);
clubsRouter.post('/:clubId/memberships', requireAuth, requireRole(['student']), validate(joinClubSchema), ctrl.requestMembership);
clubsRouter.delete('/memberships/:id', requireAuth, requireRole(['student']), ctrl.deleteMyMembership);

// Faculty coordinator (or admin): view pending club membership queue & verify/reject
clubsRouter.get('/memberships/pending', requireAuth, requireRole(['faculty', 'dept_head', 'admin']), ctrl.getPendingMemberships);
clubsRouter.patch(
  '/memberships/:id/verify',
  requireAuth,
  requireRole(['faculty', 'dept_head', 'admin']),
  validate(verifyMembershipSchema),
  ctrl.verifyMembership,
);
