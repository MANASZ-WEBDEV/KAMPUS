import { apiClient } from '@/lib/apiClient';
import type { ClubItem, ClubMembershipItem } from '../types';

export async function listClubs(includeInactive = false): Promise<ClubItem[]> {
  const res = await apiClient.get<{ data: ClubItem[] }>('/clubs', {
    params: includeInactive ? { all: 'true' } : undefined,
  });
  return res.data.data;
}

export async function createClub(body: {
  name: string;
  code: string;
  departmentId: string;
  facultyCoordinatorId: string;
  description?: string;
}): Promise<ClubItem> {
  const res = await apiClient.post<{ data: ClubItem }>('/clubs', body);
  return res.data.data;
}

export async function updateClub(
  clubId: string,
  body: Partial<{
    name: string;
    departmentId: string;
    facultyCoordinatorId: string;
    description: string;
    isActive: boolean;
  }>,
): Promise<ClubItem> {
  const res = await apiClient.patch<{ data: ClubItem }>(`/clubs/${clubId}`, body);
  return res.data.data;
}

export async function getMyMemberships(): Promise<ClubMembershipItem[]> {
  const res = await apiClient.get<{ data: ClubMembershipItem[] }>('/clubs/memberships/mine');
  return res.data.data;
}

export async function requestMembership(
  clubId: string,
  body: { position: string; session?: string },
): Promise<ClubMembershipItem> {
  const res = await apiClient.post<{ data: ClubMembershipItem }>(`/clubs/${clubId}/memberships`, body);
  return res.data.data;
}

export async function deleteMyMembership(membershipId: string): Promise<void> {
  await apiClient.delete(`/clubs/memberships/${membershipId}`);
}

export async function getPendingMemberships(): Promise<ClubMembershipItem[]> {
  const res = await apiClient.get<{ data: ClubMembershipItem[] }>('/clubs/memberships/pending');
  return res.data.data;
}

export async function verifyMembership(
  membershipId: string,
  body: { verdict: 'verified' | 'rejected'; reason?: string },
): Promise<ClubMembershipItem> {
  const res = await apiClient.patch<{ data: ClubMembershipItem }>(
    `/clubs/memberships/${membershipId}/verify`,
    body,
  );
  return res.data.data;
}
