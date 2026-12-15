import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppBar } from '@/components/layout/AppBar';
import { BottomNav } from '@/components/layout/BottomNav';
import {
  usePendingClubMemberships,
  useVerifyClubMembership,
} from '../hooks/useClubs';
import {
  approveClubEvent,
  getClubPendingEvents,
  rejectClubEvent,
} from '@/features/events/api/events.api';
import { EVENTS_QUERY_KEY } from '@/features/events/hooks/useEvents';

export default function FacultyClubQueuePage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'members' | 'events'>('members');
  const [rejectTarget, setRejectTarget] = useState<{ kind: 'member' | 'event'; id: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [toast, setToast] = useState('');

  const { data: pendingMembers = [], isLoading: membersLoading } = usePendingClubMemberships();
  const verifyMemberMut = useVerifyClubMembership();

  const { data: pendingEvents = [], isLoading: eventsLoading } = useQuery({
    queryKey: [EVENTS_QUERY_KEY, 'club-pending'],
    queryFn: getClubPendingEvents,
    staleTime: 15_000,
  });

  const approveEventMut = useMutation({
    mutationFn: ({ id, mode }: { id: string; mode: 'publish_now' | 'allow_student_publish' }) =>
      approveClubEvent(id, mode),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: [EVENTS_QUERY_KEY, 'club-pending'] });
      void qc.invalidateQueries({ queryKey: [EVENTS_QUERY_KEY] });
      setToast(
        vars.mode === 'publish_now'
          ? 'Event approved and published live.'
          : 'Event approved — student can now publish it when ready.',
      );
    },
  });

  const rejectEventMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectClubEvent(id, reason),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [EVENTS_QUERY_KEY, 'club-pending'] });
      setRejectTarget(null);
      setRejectReason('');
      setToast('Club event rejected with feedback.');
    },
  });

  async function handleConfirmReject(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectTarget || rejectReason.trim().length < 3) return;
    if (rejectTarget.kind === 'member') {
      await verifyMemberMut.mutateAsync({
        membershipId: rejectTarget.id,
        verdict: 'rejected',
        reason: rejectReason.trim(),
      });
      setRejectTarget(null);
      setRejectReason('');
      setToast('Membership request rejected.');
    } else {
      await rejectEventMut.mutateAsync({ id: rejectTarget.id, reason: rejectReason.trim() });
    }
  }

  return (
    <div className="min-h-screen bg-surface pb-24 md:pb-10">
      <AppBar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-20 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-2xl font-bold text-on-surface">
              Club Reviews &amp; Approvals
            </h1>
            <p className="text-sm text-on-surface-variant mt-0.5">
              Verify student club positions and approve student-submitted club events.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-surface-container p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('members')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'members'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Member Requests ({pendingMembers.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('events')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'events'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Event Approvals ({pendingEvents.length})
            </button>
          </div>
        </div>

        {toast && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast('')} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {rejectTarget && (
          <form
            onSubmit={handleConfirmReject}
            className="rounded-2xl border border-error/30 bg-error-container/15 p-4 flex flex-col gap-3"
          >
            <p className="text-sm font-semibold text-error">
              Provide a rejection reason (min 3 characters)
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={2}
              placeholder="Explain why this request or event is rejected…"
              className="w-full px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRejectTarget(null);
                  setRejectReason('');
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-medium text-on-surface-variant hover:bg-surface-container"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={rejectReason.trim().length < 3 || verifyMemberMut.isPending || rejectEventMut.isPending}
                className="px-4 py-1.5 rounded-xl bg-error text-on-error text-xs font-semibold disabled:opacity-50"
              >
                Confirm Reject
              </button>
            </div>
          </form>
        )}

        {tab === 'members' ? (
          membersLoading ? (
            <div className="h-32 rounded-2xl bg-surface-container animate-pulse" />
          ) : pendingMembers.length === 0 ? (
            <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/20 p-10 text-center text-sm text-on-surface-variant">
              No pending club membership requests for your clubs.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {pendingMembers.map((m) => {
                const student = typeof m.studentId === 'object' ? m.studentId : null;
                return (
                  <div
                    key={m._id}
                    className="rounded-2xl bg-surface-container-lowest border border-outline-variant/20 p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-on-surface">
                          {student?.name ?? 'Student'}
                        </span>
                        {student?.enrollmentNo && (
                          <span className="text-xs text-on-surface-variant font-mono">
                            {student.enrollmentNo}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
                          {m.clubId?.name} ({m.clubId?.code})
                        </span>
                      </div>
                      <p className="text-xs text-on-surface mt-1">
                        Claimed Position: <strong>{m.position}</strong>
                        {m.session ? ` · Session ${m.session}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          verifyMemberMut.mutate(
                            { membershipId: m._id, verdict: 'verified' },
                            { onSuccess: () => setToast('Club membership verified.') },
                          );
                        }}
                        disabled={verifyMemberMut.isPending}
                        className="px-3.5 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary/90 disabled:opacity-50"
                      >
                        Verify
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectTarget({ kind: 'member', id: m._id })}
                        className="px-3.5 py-1.5 rounded-xl border border-error/30 text-error text-xs font-semibold hover:bg-error-container/20"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : eventsLoading ? (
          <div className="h-32 rounded-2xl bg-surface-container animate-pulse" />
        ) : pendingEvents.length === 0 ? (
          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/20 p-10 text-center text-sm text-on-surface-variant">
            No student-submitted club events awaiting approval.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {pendingEvents.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl bg-surface-container-lowest border border-outline-variant/20 p-4 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        to={`/events/${ev.id}`}
                        className="font-semibold text-base text-on-surface hover:text-primary"
                      >
                        {ev.title}
                      </Link>
                      {ev.clubName && (
                        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
                          {ev.clubName}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-medium">
                        {ev.type}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant mt-1">
                      Submitted by <strong>{ev.postedBy.name}</strong>
                      {ev.deadline ? ` · Deadline: ${new Date(ev.deadline).toLocaleDateString('en-IN')}` : ''}
                    </p>
                    {ev.summary && (
                      <p className="text-xs text-on-surface mt-1.5">{ev.summary}</p>
                    )}
                  </div>

                  <Link
                    to={`/events/${ev.id}`}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Inspect Details →
                  </Link>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-outline-variant/15">
                  <button
                    type="button"
                    onClick={() => setRejectTarget({ kind: 'event', id: ev.id })}
                    className="px-3.5 py-1.5 rounded-xl border border-error/30 text-error text-xs font-semibold hover:bg-error-container/20"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      approveEventMut.mutate({ id: ev.id, mode: 'allow_student_publish' })
                    }
                    disabled={approveEventMut.isPending}
                    className="px-3.5 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20 disabled:opacity-50"
                  >
                    Approve (Student Publishes)
                  </button>
                  <button
                    type="button"
                    onClick={() => approveEventMut.mutate({ id: ev.id, mode: 'publish_now' })}
                    disabled={approveEventMut.isPending}
                    className="px-4 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary/90 disabled:opacity-50"
                  >
                    Approve &amp; Publish Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
