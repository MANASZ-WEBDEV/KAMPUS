import type { Response } from 'express';
import { asyncHandler } from '@/shared/utils';
import type { AuthRequest } from '@/shared/types';
import * as clubService from './club.service';

export const listClubs = asyncHandler<AuthRequest>(async (req, res: Response) => {
  const includeInactive = req.user.role === 'admin' && req.query.all === 'true';
  const data = await clubService.listClubs(includeInactive);
  res.status(200).json({ data });
});

export const createClub = asyncHandler<AuthRequest>(async (req, res: Response) => {
  const data = await clubService.createClub(req.body);
  res.status(201).json({ data });
});

export const updateClub = asyncHandler<AuthRequest>(async (req, res: Response) => {
  const data = await clubService.updateClub(req.params.id as string, req.body);
  res.status(200).json({ data });
});

export const requestMembership = asyncHandler<AuthRequest>(async (req, res: Response) => {
  const data = await clubService.requestMembership(req.user, req.params.clubId as string, req.body);
  res.status(201).json({ data });
});

export const getMyMemberships = asyncHandler<AuthRequest>(async (req, res: Response) => {
  const data = await clubService.getMyMemberships(req.user);
  res.status(200).json({ data });
});

export const deleteMyMembership = asyncHandler<AuthRequest>(async (req, res: Response) => {
  const data = await clubService.deleteMyMembership(req.user, req.params.id as string);
  res.status(200).json({ data });
});

export const getPendingMemberships = asyncHandler<AuthRequest>(async (req, res: Response) => {
  const data = await clubService.getPendingMemberships(req.user);
  res.status(200).json({ data });
});

export const verifyMembership = asyncHandler<AuthRequest>(async (req, res: Response) => {
  const data = await clubService.verifyMembership(req.user, req.params.id as string, req.body);
  res.status(200).json({ data });
});
