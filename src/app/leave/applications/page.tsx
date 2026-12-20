'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Filter, X } from 'lucide-react';
import * as L from '@/lib/leave';
import { fetchMe } from '@/lib/auth';

export default function LeaveApplicationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<L.LeaveApplication[]>([]);
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busyId, setBusyId] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [employee, setEmployee] = useState('');
  const [department, setDepartment] = useState('');
  const [leaveType, setLeaveType] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const manager = role === 'org_admin' || role === 'hr_manager';

  const load = useCallback(async (isManager: boolean) => {
    setLoading(true); setError('');
    try {
      const result = isManager ? await L.fetchApplications({ page: 1, pageSize: 200 }) : await L.fetchMyApplications({ page: 1, pageSize: 200 });
      setItems(Array.isArray(result.data) ? result.data : []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Leave applications could not be loaded.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchMe().then((user) => {
      if (!active) return;
      setRole(user.role ?? 'employee');
      if (user.role === 'employee' || user.role === 'org_admin' || user.role === 'hr_manager') void load(user.role !== 'employee');
      else router.replace('/leave');
    }).catch(() => router.replace('/login'));
    return () => { active = false; };
  }, [load, router]);

  const employees = useMemo(() => [...new Map(items.map((item) => [item.employeeProfile?.id ?? item.employeeProfileId, { id: item.employeeProfile?.id ?? item.employeeProfileId, name: item.employeeProfile?.user ? `${item.employeeProfile.user.firstName} ${item.employeeProfile.user.lastName}` : item.employeeProfile?.employeeId ?? item.employeeProfileId }])).values()], [items]);
  const departments = useMemo(() => [...new Map(items.flatMap((item) => item.employeeProfile?.department ? [[item.employeeProfile.department.id, item.employeeProfile.department.name] as const] : [])).entries()], [items]);
  const leaveTypes = useMemo(() => [...new Set(items.map((item) => item.leaveType?.name ?? item.leaveTypeId))], [items]);
  const activeFilterCount = Number(Boolean(employee)) + Number(Boolean(department)) + Number(Boolean(leaveType)) + Number(Boolean(status)) + Number(Boolean(from)) + Number(Boolean(to));
  const visible = useMemo(() => items.filter((item) => {
    const type = item.leaveType?.name ?? item.leaveTypeId;
    return (!employee || (item.employeeProfile?.id ?? item.employeeProfileId) === employee)
      && (!department || item.employeeProfile?.department?.id === department)
      && (!leaveType || type === leaveType)
      && (!status || item.status === status)
      && (!from || item.endDate.slice(0, 10) >= from)
      && (!to || item.startDate.slice(0, 10) <= to);
  }), [items, employee, department, leaveType, status, from, to]);

  const clearFilters = () => { setEmployee(''); setDepartment(''); setLeaveType(''); setStatus(''); setFrom(''); setTo(''); };
  const cancel = async (id: string) => {
    if (!window.confirm('Cancel this leave application?')) return;
    setMessage(''); setError('');
    try { await L.cancelApplication(id, 'Cancelled by employee'); setMessage('Application cancelled.'); await load(false); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Cancellation failed.'); }
  };
  const review = async (id: string, action: 'approve' | 'reject') => {
    const reason = action === 'reject' ? window.prompt('Reason for rejecting this leave request (required):') : undefined;
    if (action === 'reject' && !reason?.trim()) return;
    setBusyId(id); setError(''); setMessage('');
    try {
      if (action === 'approve') await L.approveApplication(id, 'Approved in demo workspace');
      else await L.rejectApplication(id, reason!.trim());
      setMessage(action === 'approve' ? 'Leave application approved.' : 'Leave application rejected.');
      await load(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : `Could not ${action} this leave application.`); }
    finally { setBusyId(''); }
  };

  if (loading) return <div className="px-4 py-8 text-sm text-slate-500" aria-busy="true">Loading leave applications…</div>;
  return <div className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold tracking-tight text-foreground">{manager ? 'Leave applications' : 'My leave applications'}</h1><p className="mt-1 text-sm text-muted-foreground">{manager ? 'Review and filter employee leave requests.' : 'History and status of your leave requests.'}</p></div>{manager && <div className="relative"><Button type="button" variant="outline" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)}><Filter className="mr-2 h-4 w-4"/>Filter{activeFilterCount > 0 && <span className="ml-2 rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{activeFilterCount}</span>}</Button>{filtersOpen && <div className="absolute right-0 top-full z-30 mt-2 grid w-[min(22rem,calc(100vw-2rem))] gap-3 rounded-xl border border-border bg-card p-4 shadow-xl"><div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Filter leave records</h2><button type="button" onClick={() => setFiltersOpen(false)} aria-label="Close leave filters"><X className="h-4 w-4"/></button></div><label className="grid gap-1 text-sm">Employee<select value={employee} onChange={(event) => setEmployee(event.target.value)} className="h-10 rounded-lg border border-border bg-background px-3"><option value="">All employees</option>{employees.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="grid gap-1 text-sm">Department<select value={department} onChange={(event) => setDepartment(event.target.value)} className="h-10 rounded-lg border border-border bg-background px-3"><option value="">All departments</option>{departments.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label><label className="grid gap-1 text-sm">Leave type<select value={leaveType} onChange={(event) => setLeaveType(event.target.value)} className="h-10 rounded-lg border border-border bg-background px-3"><option value="">All leave types</option>{leaveTypes.map((type) => <option key={type}>{type}</option>)}</select></label><label className="grid gap-1 text-sm">Status<select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-lg border border-border bg-background px-3"><option value="">All statuses</option>{['PENDING','APPROVED','REJECTED','CANCELLED'].map((item) => <option key={item}>{item}</option>)}</select></label><div className="grid grid-cols-2 gap-2"><label className="grid gap-1 text-sm">From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="h-10 rounded-lg border border-border bg-background px-2"/></label><label className="grid gap-1 text-sm">To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="h-10 rounded-lg border border-border bg-background px-2"/></label></div><div className="flex justify-between"><Button type="button" size="sm" variant="outline" onClick={clearFilters}>Clear filters</Button><Button type="button" size="sm" onClick={() => setFiltersOpen(false)}>Apply filters</Button></div></div>}</div>}</header>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}{message && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p>}
    {manager && activeFilterCount > 0 && <div className="flex flex-wrap items-center gap-2 text-xs"><span className="text-muted-foreground">Active filters</span>{[employee && `Employee: ${employees.find((item) => item.id === employee)?.name}`, department && `Department: ${departments.find(([id]) => id === department)?.[1]}`, leaveType && `Type: ${leaveType}`, status && `Status: ${status}`, from && `From: ${from}`, to && `To: ${to}`].filter(Boolean).map((filter) => <span key={filter} className="rounded-full bg-muted px-2.5 py-1">{filter}</span>)}</div>}
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">{visible.length === 0 ? <div className="px-4 py-8 text-sm text-muted-foreground">{items.length ? 'No leave records match these filters.' : 'No applications found.'}</div> : <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground"><tr>{manager && <th className="px-4 py-3">Employee</th>}<th className="px-4 py-3">Type</th><th className="px-4 py-3">Dates</th><th className="px-4 py-3">Days</th><th className="px-4 py-3">Status</th>{manager && <th className="px-4 py-3">Review</th>}{!manager && <th className="px-4 py-3">Action</th>}</tr></thead><tbody className="divide-y divide-border">{visible.map((item) => <tr key={item.id} className="hover:bg-muted/30">{manager && <td className="px-4 py-3">{item.employeeProfile?.user ? `${item.employeeProfile.user.firstName} ${item.employeeProfile.user.lastName}` : item.employeeProfile?.employeeId ?? item.employeeProfileId}<p className="text-xs text-muted-foreground">{item.employeeProfile?.department?.name ?? ''}</p></td>}<td className="px-4 py-3">{item.leaveType?.name ?? item.leaveTypeId}</td><td className="px-4 py-3">{item.startDate.slice(0, 10)} → {item.endDate.slice(0, 10)}</td><td className="px-4 py-3">{Number(item.daysRequested)}</td><td className="px-4 py-3"><Badge variant={item.status === 'APPROVED' ? 'success' : item.status === 'REJECTED' ? 'danger' : item.status === 'CANCELLED' ? 'default' : 'warning'}>{item.status}</Badge></td>{manager && <td className="px-4 py-3">{item.status === 'PENDING' && <div className="flex gap-2"><Button size="sm" disabled={busyId === item.id} onClick={() => void review(item.id, 'approve')}>Approve</Button><Button variant="outline" size="sm" disabled={busyId === item.id} onClick={() => void review(item.id, 'reject')}>Reject</Button></div>}</td>}{!manager && <td className="px-4 py-3">{(item.status === 'PENDING' || item.status === 'APPROVED') && <Button variant="outline" size="sm" onClick={() => void cancel(item.id)}>Cancel</Button>}</td>}</tr>)}</tbody></table></div>}</div>
  </div>;
}
