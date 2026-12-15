import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppBar } from '@/components/layout/AppBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { apiClient } from '@/lib/apiClient';
import { createClub, updateClub } from '../api/clubs.api';
import { clubKeys, useClubs } from '../hooks/useClubs';

interface DeptOption {
  id: string;
  code: string;
  name: string;
}

interface StaffOption {
  id: string;
  name: string;
  role: string;
  enrollmentNo: string;
}

export default function AdminClubsPage() {
  const qc = useQueryClient();
  const { data: clubs = [], isLoading } = useClubs(true);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [facultyCoordinatorId, setFacultyCoordinatorId] = useState('');
  const [description, setDescription] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const { data: depts = [] } = useQuery<DeptOption[]>({
    queryKey: ['admin-depts-for-clubs'],
    queryFn: async () => {
      const res = await apiClient.get<{ data: Array<{ department: DeptOption }> }>('/analytics/department-ranking');
      return res.data.data.map((r) => r.department);
    },
    staleTime: 300_000,
  });

  const { data: staff = [] } = useQuery<StaffOption[]>({
    queryKey: ['admin-staff-for-clubs'],
    queryFn: async () => {
      const res = await apiClient.get<{ data: { users: StaffOption[] } }>('/admin/users', {
        params: { role: 'faculty', limit: 100 },
      });
      return res.data.data.users ?? [];
    },
    staleTime: 60_000,
  });

  const createMut = useMutation({
    mutationFn: createClub,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: clubKeys.all });
      setName('');
      setCode('');
      setDescription('');
      setMsg('Club created and faculty coordinator assigned.');
      setErr('');
    },
    onError: (e: unknown) => {
      const m =
        (e as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ??
        'Failed to create club.';
      setErr(m);
    },
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => updateClub(id, { isActive }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: clubKeys.all }),
  });

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (!name.trim() || !code.trim() || !departmentId || !facultyCoordinatorId) {
      setErr('Name, code, department, and faculty coordinator are required.');
      return;
    }
    createMut.mutate({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      departmentId,
      facultyCoordinatorId,
      description: description.trim() || undefined,
    });
  }

  return (
    <div className="min-h-screen bg-surface pb-24 md:pb-10">
      <AppBar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-20 flex flex-col gap-6">
        <div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">Manage Campus Clubs</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">
            Create clubs and assign the main faculty coordinator responsible for verifying members and events.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-surface-container-lowest border border-outline-variant/20 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-on-surface-variant">Club Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. ACM Student Chapter"
              className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-on-surface-variant">Club Code *</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. ACM"
              className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm uppercase"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-on-surface-variant">Department *</label>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm"
            >
              <option value="">Select department…</option>
              {depts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-on-surface-variant">Main Faculty Coordinator *</label>
            <select
              value={facultyCoordinatorId}
              onChange={(e) => setFacultyCoordinatorId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm"
            >
              <option value="">Select faculty…</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.enrollmentNo})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 flex flex-col gap-1">
            <label className="text-xs font-medium text-on-surface-variant">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief club focus…"
              className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm"
            />
          </div>

          {err && <p className="sm:col-span-2 text-xs text-error font-medium">{err}</p>}
          {msg && <p className="sm:col-span-2 text-xs text-emerald-700 font-medium">{msg}</p>}

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={createMut.isPending}
              className="px-5 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
            >
              {createMut.isPending ? 'Creating…' : 'Create Club'}
            </button>
          </div>
        </form>

        {isLoading ? (
          <div className="h-32 rounded-2xl bg-surface-container animate-pulse" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {clubs.map((c) => {
              const coord = typeof c.facultyCoordinator === 'object' ? c.facultyCoordinator.name : '—';
              const dept = typeof c.department === 'object' ? c.department.code : '—';
              return (
                <div
                  key={c.id}
                  className="rounded-2xl bg-surface-container-lowest border border-outline-variant/20 p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-on-surface">{c.name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-xs font-mono">
                        {c.code}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant mt-1">
                      Dept: {dept} · Coordinator: <strong>{coord}</strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleMut.mutate({ id: c.id, isActive: !c.isActive })}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold border ${
                      c.isActive
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-outline-variant/30 bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Inactive'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
