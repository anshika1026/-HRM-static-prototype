'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/http';
import { readApi, type DocumentProfile, fetchDocumentFile } from './document-api';
import { createStoredZip } from '@/lib/browser-zip';
import { Download } from 'lucide-react';

type EmployeeSummary = { employee: { id: string; employeeId: string; firstName: string; lastName: string; email: string; department: string | null; designation: string | null }; completion: { hasRequirements: boolean; overallPercent: number; missingMandatoryCount: number; pendingVerificationCount: number; rejectedCount: number } };
type Listing = { items: EmployeeSummary[]; page: number; limit: number; total: number; pages: number };

export default function EmployeeDocumentsList({ completionView = false }: { completionView?: boolean } = {}) {
  const [result, setResult] = useState<Listing>({ items: [], page: 1, limit: 20, total: 0, pages: 0 });
  const [page, setPage] = useState(1); const [search, setSearch] = useState(''); const [completion, setCompletion] = useState('all');
  const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [zipBusy, setZipBusy] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const query = new URLSearchParams({ page: String(page), limit: '20', completion }); if (search.trim()) query.set('search', search.trim());
      const response = await readApi<Partial<Listing>>(await apiFetch(`/documents/employees?${query}`));
      setResult({ items: Array.isArray(response.items) ? response.items : [], page: response.page ?? page, limit: response.limit ?? 20, total: response.total ?? 0, pages: response.pages ?? 0 });
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load employee documents.'); }
    finally { setLoading(false); }
  }, [page, search, completion]);
  useEffect(() => { void load(); }, [load]);
  const downloadAll = async (employee: EmployeeSummary['employee']) => {
    setZipBusy(employee.id); setNotice(''); setError('');
    try {
      const profile = await readApi<DocumentProfile>(await apiFetch(`/documents/employees/${encodeURIComponent(employee.id)}`));
      const available = profile.documents.filter((document) => document.versionId && document.filename);
      if (!available.length) { setNotice(`${employee.firstName} ${employee.lastName} has no available documents to download.`); return; }
      const files: Array<{ name: string; data: Uint8Array }> = [];
      let unavailable = 0;
      for (const document of available) {
        try {
          const blob = await fetchDocumentFile(document.versionId!, true);
          const name = (document.filename ?? document.name).replace(/[\\/\\:*?"<>|]/g, '_');
          files.push({ name, data: new Uint8Array(await blob.arrayBuffer()) });
        } catch { unavailable++; }
      }
      if (!files.length) { setNotice(`No document files for ${employee.firstName} ${employee.lastName} were available to archive.`); return; }
      const zip = createStoredZip(files);
      const objectUrl = URL.createObjectURL(zip);
      const link = document.createElement('a');
      const safeName = `${employee.firstName} ${employee.lastName}`.replace(/[\\/\\:*?"<>|]/g, '_').trim();
      link.href = objectUrl; link.download = `${safeName}_docs.zip`; document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
      setNotice(`Downloaded ${files.length} document${files.length === 1 ? '' : 's'} for ${employee.firstName} ${employee.lastName}.${unavailable ? ` ${unavailable} unavailable file${unavailable === 1 ? ' was' : 's were'} skipped.` : ''}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to create the employee document archive.'); }
    finally { setZipBusy(''); }
  };
  return <div className="space-y-5">
    <header><h2 className="text-xl font-bold">{completionView ? 'Document Completion' : 'Employee Documents'}</h2><p className="mt-1 text-sm text-muted-foreground">{completionView ? 'Track required document completion, missing items, and reviews across your organization.' : 'Review document completion for employees in your organization.'}</p></header>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-200">{error} <button className="ml-2 underline" onClick={() => void load()}>Retry</button></p>}
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">{notice}</p>}
    <div className="flex flex-col gap-3 sm:flex-row"><input aria-label="Search employees" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Search name, employee ID, email or department" className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm" /><select aria-label="Filter by completion" value={completion} onChange={(e) => { setPage(1); setCompletion(e.target.value); }} className="h-11 rounded-xl border border-border bg-background px-3 text-sm"><option value="all">All profiles</option><option value="incomplete">Incomplete</option><option value="complete">Complete</option></select></div>
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-muted/60 text-xs uppercase text-muted-foreground"><tr>{['Employee', 'Employee ID', 'Department / Designation', 'Completion', 'Missing', 'Pending review', 'Rejected', 'Actions'].map((name) => <th key={name} className="px-4 py-3 font-semibold">{name}</th>)}</tr></thead><tbody className="divide-y divide-border">
        {loading ? Array.from({ length: 5 }, (_, i) => <tr key={i}><td colSpan={8} className="px-4 py-5"><div className="h-5 animate-pulse rounded bg-muted" /></td></tr>) : result.items.map(({ employee, completion: profile }) => <tr key={employee.id} className="hover:bg-muted/30"><td className="px-4 py-3"><div className="font-medium">{employee.firstName} {employee.lastName}</div><div className="text-xs text-muted-foreground">{employee.email}</div></td><td className="px-4 py-3">{employee.employeeId}</td><td className="px-4 py-3">{employee.department ?? 'Unassigned'}<div className="text-xs text-muted-foreground">{employee.designation ?? ''}</div></td><td className="px-4 py-3"><div className="flex items-center gap-2"><div className="h-2 w-20 overflow-hidden rounded-full bg-muted"><div className="h-full bg-blue-600" style={{ width: `${profile.overallPercent}%` }} /></div><span>{profile.hasRequirements ? `${profile.overallPercent}%` : 'Setup needed'}</span></div></td><td className="px-4 py-3">{profile.missingMandatoryCount}</td><td className="px-4 py-3">{profile.pendingVerificationCount}</td><td className="px-4 py-3">{profile.rejectedCount}</td><td className="px-4 py-3"><div className="flex flex-wrap gap-2"><Link className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-blue-700 hover:bg-muted dark:text-blue-300" href={`/documents/employees/${employee.id}`}>Open file</Link><button type="button" disabled={zipBusy === employee.id} onClick={() => void downloadAll(employee)} aria-label={`Download all documents for ${employee.firstName} ${employee.lastName}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-muted disabled:opacity-60"><Download className="h-3.5 w-3.5"/>{zipBusy === employee.id ? 'Preparing…' : 'Download ZIP'}</button></div></td></tr>)}
      </tbody></table></div>
      {!loading && result.items.length === 0 && <p className="p-10 text-center text-sm text-muted-foreground">No employees match this search.</p>}
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm text-muted-foreground"><span>{result.total} employees</span><div className="flex gap-2"><button disabled={page <= 1 || loading} onClick={() => setPage((n) => Math.max(1, n - 1))} className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-50">Previous</button><span className="px-2 py-1.5">{result.pages ? `${page} / ${result.pages}` : '0 / 0'}</span><button disabled={page >= result.pages || loading} onClick={() => setPage((n) => n + 1)} className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-50">Next</button></div></div>
    </div>
  </div>;
}
