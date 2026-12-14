import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useClubs,
  useDeleteClubMembership,
  useMyClubMemberships,
  useRequestClubMembership,
} from '../hooks/useClubs';
import type { ClubMembershipStatus } from '../types';

const STATUS_STYLE: Record<ClubMembershipStatus, { label: string; cls: string }> = {
  verified: { label: 'Verified', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  pending:  { label: 'Pending Faculty', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
  rejected: { label: 'Rejected', cls: 'bg-error-container/30 text-error border border-error/20' },
};

export function ClubBadgesSection() {
  const navigate = useNavigate();
  const { data: clubs = [] } = useClubs();
  const { data: memberships = [], isLoading } = useMyClubMemberships();
  const requestMut = useRequestClubMembership();
  const deleteMut = useDeleteClubMembership();

  const [openAdd, setOpenAdd] = useState(false);
  const [clubId, setClubId] = useState('');
  const [position, setPosition] = useState('');
  const [session, setSession] = useState('2026-27');
  const [errMsg, setErrMsg] = useState('');

  const hasVerifiedClub = memberships.some((m) => m.status === 'verified');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg('');
    if (!clubId || !position.trim()) {
      setErrMsg('Please select a club and enter your position.');
      return;
    }
    try {
      await requestMut.mutateAsync({
        clubId,
        position: position.trim(),
        session: session.trim() || undefined,
      });
      setClubId('');
      setPosition('');
      setOpenAdd(false);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ??
        'Could not submit club membership request.';
      setErrMsg(msg);
    }
  }

  return (
    <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/20 p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-base font-semibold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-primary">groups</span>
            Clubs &amp; Positions
          </h2>
          <p className="font-body-sm text-xs text-on-surface-variant mt-0.5">
            Join multiple campus clubs and get your position verified by the club&apos;s faculty coordinator.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasVerifiedClub && (
            <button
              type="button"
              onClick={() => navigate('/events/new')}
              className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary font-label-md text-xs font-semibold hover:bg-primary/15 transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">add_circle</span>
              Post Club Event
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpenAdd((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-primary text-on-primary font-label-md text-xs font-semibold hover:bg-primary/90 transition-colors flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">{openAdd ? 'close' : 'add'}</span>
            {openAdd ? 'Cancel' : 'Add Club & Position'}
          </button>
        </div>
      </div>

      {openAdd && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-surface-container-low border border-outline-variant/20 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-xs text-on-surface-variant">Club *</label>
            <select
              value={clubId}
              onChange={(e) => setClubId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-sm text-on-surface"
            >
              <option value="">Select a club…</option>
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-xs text-on-surface-variant">Position / Role *</label>
            <input
              type="text"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder="e.g. Technical Lead, President, Member"
              maxLength={80}
              className="px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-sm text-on-surface"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-xs text-on-surface-variant">Session</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={session}
                onChange={(e) => setSession(e.target.value)}
                placeholder="2026-27"
                maxLength={20}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-sm text-on-surface"
              />
              <button
                type="submit"
                disabled={requestMut.isPending}
                className="shrink-0 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary/90 disabled:opacity-50"
              >
                {requestMut.isPending ? 'Sending…' : 'Submit'}
              </button>
            </div>
          </div>

          {errMsg && (
            <p className="sm:col-span-3 text-xs text-error font-medium">{errMsg}</p>
          )}
        </form>
      )}

      {isLoading ? (
        <div className="h-14 rounded-xl bg-surface-container animate-pulse" />
      ) : memberships.length === 0 ? (
        <p className="text-sm text-on-surface-variant">
          No club memberships added yet. Click <strong>Add Club &amp; Position</strong> to request faculty verification.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {memberships.map((m) => {
            const st = STATUS_STYLE[m.status];
            const coordName =
              m.clubId?.facultyCoordinatorId && typeof m.clubId.facultyCoordinatorId === 'object'
                ? m.clubId.facultyCoordinatorId.name
                : 'Faculty Coordinator';

            return (
              <div
                key={m._id}
                className="rounded-xl border border-outline-variant/20 bg-surface-container-low/60 p-3.5 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-on-surface truncate">
                      {m.clubId?.name ?? 'Club'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface mt-1">
                    Position: <span className="font-medium">{m.position}</span>
                    {m.session ? ` · ${m.session}` : ''}
                  </p>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">
                    Verifier: {coordName}
                  </p>
                  {m.status === 'rejected' && m.rejectionReason && (
                    <p className="text-[11px] text-error mt-1">Reason: {m.rejectionReason}</p>
                  )}
                </div>

                {m.status !== 'verified' && (
                  <button
                    type="button"
                    onClick={() => deleteMut.mutate(m._id)}
                    disabled={deleteMut.isPending}
                    title="Remove request"
                    className="shrink-0 p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/20 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
