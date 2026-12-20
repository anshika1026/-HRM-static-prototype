'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Activity, CheckCircle2, Users, Plus, Search, Star, X } from 'lucide-react';
import { apiFetch } from '@/lib/http';
import { fetchMe, type AuthUser } from '@/lib/auth';

type Review = { id: string; cycle: string; status: 'IN_PROGRESS' | 'COMPLETED' | 'NOT_STARTED' | string; rating: number; goals: number; updatedAt: string; employeeProfile: { id: string; employeeId: string; firstName: string; lastName: string; department?: { name: string }; designation?: { name: string }; user: { firstName: string; lastName: string; email: string } } };
const formatStatus = (value: string) => value.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function PerformancePage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [period, setPeriod] = useState<'WEEKLY' | 'MONTHLY'>('MONTHLY');
  const [selected, setSelected] = useState<Review | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [employeeId, setEmployeeId] = useState('employee-1');
  const [rating, setRating] = useState('4.0');
  const [saving, setSaving] = useState(false);
  const canManage = Boolean(user?.permissions.includes('performance.manage'));

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await apiFetch('/performance');
      const data = await response.json() as { items?: Review[] };
      if (!response.ok) throw new Error('Could not load performance reviews.');
      setReviews(data.items ?? []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load performance reviews.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void fetchMe().then(setUser).catch(() => setUser(null)); }, []);
  useEffect(() => { if (user) void load(); }, [user, load]);

  const visible = useMemo(() => {
    const now = new Date();
    const daysFromMonday = (now.getDay() + 6) % 7;
    const start = period === 'WEEKLY' ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysFromMonday) : new Date(now.getFullYear(), now.getMonth(), 1);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate()); end.setHours(23, 59, 59, 999);
    return reviews.filter((review) => {
      const updated = new Date(`${review.updatedAt.slice(0, 10)}T12:00:00`);
      const text = `${review.employeeProfile.firstName} ${review.employeeProfile.lastName} ${review.employeeProfile.employeeId} ${review.employeeProfile.department?.name ?? ''}`.toLowerCase();
      return updated >= start && updated <= end && text.includes(query.trim().toLowerCase()) && (!status || review.status === status);
    });
  }, [period, query, reviews, status]);
  const average = visible.length ? visible.reduce((sum, review) => sum + Number(review.rating || 0), 0) / visible.length : 0;
  const completed = visible.filter((review) => review.status === 'COMPLETED').length;
  const ratingCounts = [1, 2, 3, 4, 5].map((score) => visible.filter((review) => Math.round(Number(review.rating)) === score).length);

  const updateReview = async (review: Review, patch: Partial<Review>) => {
    setSaving(true); setError('');
    try {
      const response = await apiFetch(`/performance/${review.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
      if (!response.ok) throw new Error('The review could not be updated.');
      const updated = await response.json() as Review;
      setReviews((items) => items.map((item) => item.id === updated.id ? updated : item));
      setSelected(updated);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'The review could not be updated.'); }
    finally { setSaving(false); }
  };

  const createReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true); setError('');
    try {
      const response = await apiFetch('/performance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ employeeId, rating: Number(rating), cycle: '2026 Annual Review', goals: 3 }) });
      if (!response.ok) throw new Error('The review could not be created.');
      const created = await response.json() as Review;
      setReviews((items) => [created, ...items]); setSelected(created); setFormOpen(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'The review could not be created.'); }
    finally { setSaving(false); }
  };

  return <main className="mx-auto max-w-[1500px] space-y-6 p-4 sm:p-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-medium text-orange-700 dark:text-orange-300">People / Performance</p><h1 className="mt-1 text-3xl font-bold tracking-tight">{user?.role === 'employee' ? 'My Performance' : 'Performance Management'}</h1><p className="mt-1 text-sm text-muted-foreground">Review progress, goals, and outcomes for the selected period.</p></div><div className="flex flex-wrap items-center gap-2"><label className="text-xs font-medium text-muted-foreground">Date period<select aria-label="Performance date period" value={period} onChange={(event) => setPeriod(event.target.value as 'WEEKLY' | 'MONTHLY')} className="ml-2 h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"><option value="WEEKLY">Weekly</option><option value="MONTHLY">Monthly</option></select></label>{canManage && <button onClick={() => setFormOpen(true)} className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"><Plus className="h-4 w-4"/>Create review</button>}</div></header>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{ label: 'Review records', value: visible.length, icon: Users }, { label: 'Completed reviews', value: completed, icon: CheckCircle2 }, { label: 'In progress', value: visible.filter((item) => item.status === 'IN_PROGRESS').length, icon: Activity }, { label: 'Average rating', value: reviews.length ? `${average.toFixed(1)} / 5` : '0 / 5', icon: Star }].map(({ label, value, icon: Icon }) => <article key={label} className="rounded-2xl border border-border bg-card p-4 shadow-sm"><div className="flex items-center justify-between text-sm text-muted-foreground"><span>{label}</span><Icon className="h-4 w-4 text-orange-600"/></div><p className="mt-3 text-3xl font-bold">{loading ? '—' : value}</p></article>)}</section>
    <section className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]"><article className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><div><h2 className="font-semibold">Review register</h2><p className="mt-1 text-xs text-muted-foreground">{visible.length} records in the current view</p></div><div className="flex flex-wrap gap-2"><label className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"/><input aria-label="Search performance reviews" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employee" className="h-10 w-48 rounded-lg border border-border bg-background pl-9 pr-3 text-sm"/></label><select aria-label="Filter reviews by status" value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm"><option value="">All statuses</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option><option value="NOT_STARTED">Not started</option></select></div></div>{loading ? <div aria-busy="true" className="h-48 animate-pulse bg-muted/40"/> : <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-muted/50 text-xs uppercase text-muted-foreground"><tr>{['Employee','Department','Review cycle','Goals','Rating','Status','Updated','Details'].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-border">{visible.map((review) => <tr key={review.id} className="hover:bg-muted/30"><td className="px-4 py-3 font-medium">{review.employeeProfile.firstName} {review.employeeProfile.lastName}<p className="text-xs font-normal text-muted-foreground">{review.employeeProfile.employeeId}</p></td><td className="px-4 py-3">{review.employeeProfile.department?.name ?? '—'}</td><td className="px-4 py-3">{review.cycle}</td><td className="px-4 py-3">{review.goals}</td><td className="px-4 py-3">{Number(review.rating).toFixed(1)} / 5</td><td className="px-4 py-3"><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{formatStatus(review.status)}</span></td><td className="px-4 py-3">{review.updatedAt}</td><td className="px-4 py-3"><button onClick={() => setSelected(review)} className="rounded-md border border-border px-3 py-1.5 text-xs font-semibold">Open</button></td></tr>)}</tbody></table>{!visible.length && <p className="p-10 text-center text-sm text-muted-foreground">No review records match these filters.</p>}</div>}</article>
      <article className="rounded-2xl border border-border bg-card p-5 shadow-sm"><h2 className="font-semibold">Rating distribution</h2><p className="mt-1 text-xs text-muted-foreground">Annual review score across visible records</p><div className="mt-5 space-y-4">{ratingCounts.map((count, index) => <div key={index} className="grid grid-cols-[42px_1fr_30px] items-center gap-2 text-xs"><span>{index + 1} star{index ? 's' : ''}</span><div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-orange-500 transition-[width]" style={{ width: `${visible.length ? count / visible.length * 100 : 0}%` }}/></div><strong className="text-right">{count}</strong></div>)}</div><div className="mt-6 rounded-xl bg-muted/40 p-4"><p className="text-xs text-muted-foreground">Review cycle</p><p className="mt-1 font-semibold">2026 Annual Review</p><p className="mt-2 text-xs text-muted-foreground">{completed} of {visible.length} visible reviews completed</p></div></article></section>
    {selected && <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><section role="dialog" aria-modal="true" aria-labelledby="review-detail-title" className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl"><div className="flex items-start justify-between"><div><p className="text-xs text-orange-700">{selected.employeeProfile.employeeId} · {selected.cycle}</p><h2 id="review-detail-title" className="mt-1 text-xl font-bold">{selected.employeeProfile.firstName} {selected.employeeProfile.lastName}</h2></div><button aria-label="Close review details" onClick={() => setSelected(null)} className="rounded-lg p-2 hover:bg-muted"><X className="h-4 w-4"/></button></div><dl className="mt-5 grid grid-cols-2 gap-4 text-sm"><div><dt className="text-muted-foreground">Department</dt><dd className="mt-1 font-medium">{selected.employeeProfile.department?.name ?? '—'}</dd></div><div><dt className="text-muted-foreground">Designation</dt><dd className="mt-1 font-medium">{selected.employeeProfile.designation?.name ?? '—'}</dd></div><div><dt className="text-muted-foreground">Goals</dt><dd className="mt-1 font-medium">{selected.goals}</dd></div><div><dt className="text-muted-foreground">Rating</dt><dd className="mt-1 font-medium">{Number(selected.rating).toFixed(1)} / 5</dd></div><div><dt className="text-muted-foreground">Status</dt><dd className="mt-1 font-medium">{formatStatus(selected.status)}</dd></div></dl>{canManage && <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-border pt-4"><button disabled={saving} onClick={() => void updateReview(selected, { rating: Math.min(5, Number(selected.rating) + 0.1), status: 'IN_PROGRESS' })} className="rounded-lg border border-border px-3 py-2 text-sm">Increase rating</button><button disabled={saving} onClick={() => void updateReview(selected, { status: 'COMPLETED' })} className="rounded-lg bg-orange-600 px-3 py-2 text-sm font-semibold text-white">Mark completed</button></div>}</section></div>}
    {formOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"><form onSubmit={createReview} className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-6 shadow-xl"><div className="flex items-center justify-between"><h2 className="text-lg font-bold">Create annual review</h2><button type="button" aria-label="Close review form" onClick={() => setFormOpen(false)}><X className="h-4 w-4"/></button></div><label className="block text-sm">Employee<select required value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3">{reviews.map((review) => <option key={review.employeeProfile.id} value={review.employeeProfile.id}>{review.employeeProfile.firstName} {review.employeeProfile.lastName}</option>)}</select></label><label className="block text-sm">Initial rating<input required type="number" min="1" max="5" step="0.1" value={rating} onChange={(event) => setRating(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3"/></label><p className="text-xs text-muted-foreground">Creates a local 2026 Annual Review with three goals.</p><div className="flex justify-end gap-2"><button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-border px-3 py-2 text-sm">Cancel</button><button disabled={saving} className="rounded-lg bg-orange-600 px-3 py-2 text-sm font-semibold text-white">{saving ? 'Saving…' : 'Create review'}</button></div></form></div>}
  </main>;
}
