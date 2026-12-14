export type ClubMembershipStatus = 'pending' | 'verified' | 'rejected';

export interface ClubItem {
  id: string;
  name: string;
  code: string;
  department: { _id: string; code: string; name: string } | string;
  facultyCoordinator: { _id: string; name: string; role: string } | string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export interface ClubMembershipItem {
  _id: string;
  studentId: string | {
    _id: string;
    name: string;
    enrollmentNo?: string;
    year?: number;
    department?: { _id: string; code: string; name: string };
  };
  clubId: {
    _id: string;
    name: string;
    code: string;
    department?: { _id: string; code: string; name: string };
    facultyCoordinatorId?: { _id: string; name: string };
    isActive?: boolean;
  };
  position: string;
  session?: string;
  status: ClubMembershipStatus;
  verifiedBy?: { _id: string; name: string } | string;
  verifiedAt?: string;
  rejectionReason?: string;
  createdAt: string;
}

export interface VerifiedClubBadge {
  membershipId: string;
  clubId: string;
  clubName: string;
  clubCode: string;
  position: string;
  session?: string;
}
