import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as clubsApi from '../api/clubs.api';

export const clubKeys = {
  all: ['clubs'] as const,
  list: (all?: boolean) => [...clubKeys.all, 'list', { all }] as const,
  myMemberships: () => [...clubKeys.all, 'my-memberships'] as const,
  pendingMemberships: () => [...clubKeys.all, 'pending-memberships'] as const,
};

export function useClubs(includeInactive = false) {
  return useQuery({
    queryKey: clubKeys.list(includeInactive),
    queryFn: () => clubsApi.listClubs(includeInactive),
    staleTime: 60_000,
  });
}

export function useMyClubMemberships(enabled = true) {
  return useQuery({
    queryKey: clubKeys.myMemberships(),
    queryFn: clubsApi.getMyMemberships,
    enabled,
    staleTime: 30_000,
  });
}

export function usePendingClubMemberships(enabled = true) {
  return useQuery({
    queryKey: clubKeys.pendingMemberships(),
    queryFn: clubsApi.getPendingMemberships,
    enabled,
    staleTime: 15_000,
  });
}

export function useRequestClubMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ clubId, position, session }: { clubId: string; position: string; session?: string }) =>
      clubsApi.requestMembership(clubId, { position, session }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: clubKeys.myMemberships() });
      void qc.invalidateQueries({ queryKey: ['me'] });
    },
  });
}

export function useDeleteClubMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (membershipId: string) => clubsApi.deleteMyMembership(membershipId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: clubKeys.myMemberships() });
    },
  });
}

export function useVerifyClubMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      membershipId,
      verdict,
      reason,
    }: {
      membershipId: string;
      verdict: 'verified' | 'rejected';
      reason?: string;
    }) => clubsApi.verifyMembership(membershipId, { verdict, reason }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: clubKeys.pendingMemberships() });
    },
  });
}
