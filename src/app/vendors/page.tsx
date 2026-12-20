'use client';

import { type FormEvent, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, Check, ChevronLeft, ChevronRight, Clock3, Download, Eye, Pencil, Plus, Search, Star, Users, X, Trash2 } from 'lucide-react';
import { AuthUser, fetchMe } from '@/lib/auth';
import { apiFetch } from '@/lib/http';
import { IconVendors } from '@/components/ui/icons';
import { formatCurrency } from '@/lib/currency';

type VendorStatus = 'ACTIVE' | 'PENDING' | 'ON_HOLD' | 'INACTIVE';
type Purchase = { id: string; purchaseDate: string; title?: string; description: string; quantity: string | number; unitPrice: string | number; totalAmount: string | number; amount?: number; referenceNumber: string | null; notes: string | null; paymentMethod?: string; paymentDetails?: string; status: string };
type Vendor = { id: string; vendorName: string; category: string; contactPerson: string; email: string | null; phone: string | null; address: string | null; taxId?: string | null; paymentTerms?: string | null; invoiceDetails?: string | null; paymentDetails?: string | null; paymentStatus?: string; description: string | null; status: VendorStatus; rating: number | string | null; notes: string | null; createdAt: string; purchaseCount?: number; totalSpend?: string; firstPurchaseDate?: string | null; lastPurchaseDate?: string | null; purchases?: Purchase[]; audit?: Array<{ id: string; action: string; createdAt: string; user: { firstName: string; lastName: string } | null }> };
type VendorForm = { vendorName: string; category: string; contactPerson: string; email: string; phone: string; address: string; taxId: string; paymentTerms: string; invoiceDetails: string; paymentDetails: string; paymentStatus: string; description: string; status: VendorStatus; rating: string; notes: string };
type Stats = { total: number; active: number; inactive: number; pending: number; onHold: number; categories: Array<{ category: string; count: number }> };
const initialForm: VendorForm = { vendorName: '', category: '', contactPerson: '', email: '', phone: '', address: '', taxId: '', paymentTerms: '', invoiceDetails: '', paymentDetails: '', paymentStatus: 'PENDING', description: '', status: 'PENDING', rating: '', notes: '' };
const statuses: VendorStatus[] = ['ACTIVE', 'PENDING', 'ON_HOLD', 'INACTIVE'];
const statusLabel: Record<VendorStatus, string> = { ACTIVE: 'Active', PENDING: 'Pending', ON_HOLD: 'On Hold', INACTIVE: 'Inactive' };

async function readJson<T>(response: Response): Promise<T> {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof body === 'object' && body !== null && 'message' in body ? String((body as { message: unknown }).message) : 'The request could not be completed.';
    throw new Error(message);
  }
  return body as T;
}

export default function VendorsPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [items, setItems] = useState<Vendor[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, active: 0, inactive: 0, pending: 0, onHold: 0, categories: [] });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [modal, setModal] = useState<'create' | 'edit' | 'view' | 'purchase' | null>(null);
  const [selected, setSelected] = useState<Vendor | null>(null);
  const [form, setForm] = useState<VendorForm>(initialForm);
  const [formError, setFormError] = useState('');
  const [purchaseForm, setPurchaseForm] = useState({ purchaseDate: new Date().toISOString().slice(0, 10), title: '', amount: '', referenceNumber: '', paymentStatus: 'Unpaid', paymentMethod: '', paymentDetails: '', notes: '' });
  const [purchaseError, setPurchaseError] = useState('');
  const limit = 5;
  const canManage = user?.role === 'org_admin' || Boolean(user?.permissions.includes('vendors.manage'));
  const canView = canManage || Boolean(user?.permissions.includes('vendors.view'));

  const queryString = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search.trim()) params.set('search', search.trim());
    if (status) params.set('status', status);
    if (category) params.set('category', category);
    params.set('sortBy', sortBy);
    params.set('sortOrder', sortOrder);
    if (from) params.set('from', new Date(`${from}T00:00:00`).toISOString());
    if (to) params.set('to', new Date(`${to}T23:59:59.999`).toISOString());
    return params.toString();
  }, [page, search, status, category, sortBy, sortOrder, from, to]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listResponse, statsResponse] = await Promise.all([apiFetch(`/vendors?${queryString}`), apiFetch('/vendors/stats')]);
      const [list, summary] = await Promise.all([readJson<{ items: Vendor[]; total: number }>(listResponse), readJson<Stats>(statsResponse)]);
      setItems(Array.isArray(list.items) ? list.items : []);
      setTotal(list.total);
      setStats({ total: summary.total ?? 0, active: summary.active ?? 0, inactive: summary.inactive ?? 0, pending: summary.pending ?? 0, onHold: summary.onHold ?? 0, categories: Array.isArray(summary.categories) ? summary.categories : [] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load vendors.');
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => { void fetchMe().then(setUser).catch(() => setUser(null)); }, []);
  useEffect(() => { if (canView) void load(); else setLoading(false); }, [canView, load]);

  const openCreate = () => { setSelected(null); setForm(initialForm); setFormError(''); setModal('create'); };
  const openEdit = (vendor: Vendor) => {
    setSelected(vendor);
    setForm({ vendorName: vendor.vendorName, category: vendor.category, contactPerson: vendor.contactPerson, email: vendor.email ?? '', phone: vendor.phone ?? '', address: vendor.address ?? '', taxId: vendor.taxId ?? '', paymentTerms: vendor.paymentTerms ?? '', invoiceDetails: vendor.invoiceDetails ?? '', paymentDetails: vendor.paymentDetails ?? '', paymentStatus: vendor.paymentStatus ?? 'PENDING', description: vendor.description ?? '', status: vendor.status, rating: vendor.rating == null ? '' : String(vendor.rating), notes: vendor.notes ?? '' });
    setFormError(''); setModal('edit');
  };
  const openView = async (vendor: Vendor) => {
    setSelected(vendor); setModal('view');
    try { setSelected(await readJson<Vendor>(await apiFetch(`/vendors/${vendor.id}`))); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to load vendor.'); setModal(null); }
  };
  const openPurchase = (vendor: Vendor) => { setSelected(vendor); setPurchaseForm({ purchaseDate: new Date().toISOString().slice(0, 10), title: '', amount: '', referenceNumber: '', paymentStatus: 'Unpaid', paymentMethod: '', paymentDetails: '', notes: '' }); setPurchaseError(''); setModal('purchase'); };

  const recordPurchase = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    setBusy(true); setPurchaseError('');
    try {
      await readJson(await apiFetch('/vendors/purchases', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ vendorId: selected.id, ...purchaseForm, amount: Number(purchaseForm.amount) }) }));
      const refreshed = await readJson<Vendor>(await apiFetch(`/vendors/${selected.id}`));
      setSelected(refreshed); setPurchaseForm({ purchaseDate: new Date().toISOString().slice(0, 10), title: '', amount: '', referenceNumber: '', paymentStatus: 'Unpaid', paymentMethod: '', paymentDetails: '', notes: '' });
      setNotice('Purchase recorded.'); setModal('view'); await load();
    } catch (err) { setPurchaseError(err instanceof Error ? err.message : 'Unable to record purchase.'); }
    finally { setBusy(false); }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setFormError(''); setBusy(true);
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { setFormError('Enter a valid email address.'); return; }
    if (!form.vendorName.trim() || !form.contactPerson.trim() || !form.category.trim()) { setFormError('Vendor name, contact person, and category are required.'); return; }
    const payload = { vendorName: form.vendorName.trim(), category: form.category.trim(), contactPerson: form.contactPerson.trim(), email: form.email.trim() || null, phone: form.phone.trim() || null, address: form.address.trim() || null, paymentTerms: form.paymentTerms.trim() || null };
    try {
      const apiPayload = user?.role === 'org_admin' ? payload : Object.fromEntries(Object.entries(payload).filter(([key]) => key !== 'rating'));
      const response = await apiFetch(selected && modal === 'edit' ? `/vendors/${selected.id}` : '/vendors', { method: selected && modal === 'edit' ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(apiPayload) });
      await readJson(response);
      setModal(null); setNotice(selected ? 'Vendor updated.' : 'Vendor added.'); await load();
    } catch (err) { setFormError(err instanceof Error ? err.message : 'Unable to save vendor.'); }
    finally { setBusy(false); }
  };

  const changeStatus = async (vendor: Vendor, next: VendorStatus) => {
    setBusy(true); setError('');
    try { await readJson(await apiFetch(`/vendors/${vendor.id}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) })); setNotice('Vendor status updated.'); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to update vendor status.'); }
    finally { setBusy(false); }
  };

  const archive = async (vendor: Vendor) => {
    if (!window.confirm(`Delete ${vendor.vendorName}? This archives it and preserves purchase history.`)) return;
    setBusy(true); setError('');
    try { await readJson(await apiFetch(`/vendors/${vendor.id}`, { method: 'DELETE' })); setNotice('Vendor deleted (archived).'); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to delete vendor.'); }
    finally { setBusy(false); }
  };

  const exportCsv = async () => {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim()); if (status) params.set('status', status); if (category) params.set('category', category);
      if (from) params.set('from', new Date(`${from}T00:00:00`).toISOString()); if (to) params.set('to', new Date(`${to}T23:59:59.999`).toISOString());
      const response = await apiFetch(`/vendors/export?${params.toString()}`);
      if (!response.ok) throw new Error('Vendor export failed.');
      const url = URL.createObjectURL(await response.blob()); const link = document.createElement('a'); link.href = url; link.download = 'vendors.csv'; link.click(); URL.revokeObjectURL(url);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to export vendors.'); }
  };

  if (!user || !canView) return <section className="mx-auto max-w-3xl rounded-2xl border border-amber-200 bg-amber-50 p-8 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100"><h1 className="text-xl font-semibold">Vendor access is restricted</h1><p className="mt-2 text-sm">Your organization role does not have permission to view vendor records.</p></section>;

  const pageCount = Math.max(1, Math.ceil(total / limit));
  return <div className="space-y-6">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="flex items-center gap-4"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><IconVendors className="h-7 w-7" /></div><div><h1 className="text-2xl font-bold tracking-tight">Vendor Management</h1><p className="mt-1 text-sm text-muted-foreground">Manage your vendors and suppliers efficiently</p></div></div>
      {canManage && <button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"><Plus className="h-4 w-4" /> Add Vendor</button>}
    </div>

    {notice && <div role="status" className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><X className="h-4 w-4" /></button></div>}
    {error && <div role="alert" className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">{error}<button onClick={() => setError('')} aria-label="Dismiss error"><X className="h-4 w-4" /></button></div>}

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <StatCard title="Total Vendors" value={stats.total} icon={<Users />} tone="blue" loading={loading} />
      <StatCard title="Active Vendors" value={stats.active} icon={<Check />} tone="green" loading={loading} />
      <StatCard title="Inactive Vendors" value={stats.inactive} icon={<X />} tone="blue" loading={loading} />
      <StatCard title="Pending Approval" value={stats.pending} icon={<Clock3 />} tone="amber" loading={loading} />
      <StatCard title="On Hold" value={stats.onHold} icon={<Star />} tone="amber" loading={loading} />
    </div>

    <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_150px_180px_150px_150px_auto]">
        <label className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search vendors by name, email or category…" className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-blue-500" /></label>
        <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-11 rounded-xl border border-border bg-background px-3 text-sm"><option value="">All Status</option>{statuses.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}</select>
        <select aria-label="Filter by category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="h-11 rounded-xl border border-border bg-background px-3 text-sm"><option value="">All Categories</option>{stats.categories.map(({ category: c, count }) => <option key={c} value={c}>{c} ({count})</option>)}</select>
        <input aria-label="Created from" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="h-11 rounded-xl border border-border bg-background px-3 text-sm" />
        <input aria-label="Created to" type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="h-11 rounded-xl border border-border bg-background px-3 text-sm" />
        <button onClick={() => void exportCsv()} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:bg-muted"><Download className="h-4 w-4" /> Export</button>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2 text-muted-foreground">Sort by<select aria-label="Sort vendors by" value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-2 text-foreground"><option value="createdAt">Created date</option><option value="vendorName">Name</option><option value="category">Category</option><option value="status">Status</option><option value="rating">Rating</option></select></label>
        <button type="button" onClick={() => setSortOrder((value) => value === 'asc' ? 'desc' : 'asc')} className="h-9 rounded-lg border border-border px-3" aria-label={`Sort ${sortOrder === 'asc' ? 'ascending' : 'descending'}`}>{sortOrder === 'asc' ? 'Ascending ↑' : 'Descending ↓'}</button>
        <div className="flex flex-wrap gap-2" aria-label="Vendor category distribution">{stats.categories.map(({ category: name, count }) => <span key={name} className="rounded-full bg-muted px-3 py-1 text-xs">{name}: {count}</span>)}</div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground"><tr>{['Vendor', 'Category', 'Contact Person', 'Email', 'Status', 'Rating', 'Actions'].map((x) => <th key={x} className="px-4 py-3 font-semibold">{x}</th>)}</tr></thead><tbody className="divide-y divide-border">{loading ? Array.from({ length: 5 }, (_, i) => <tr key={i}><td colSpan={7} className="px-4 py-5"><div className="h-5 animate-pulse rounded bg-muted" /></td></tr>) : items.map((vendor) => <tr key={vendor.id} className="hover:bg-muted/30"><td className="px-4 py-3"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">{vendor.vendorName.slice(0, 1).toUpperCase()}</span><div><p className="font-semibold">{vendor.vendorName}</p><p className="text-xs text-muted-foreground">ID {vendor.id.slice(0, 8).toUpperCase()}</p><p className="text-xs text-muted-foreground">ID {vendor.id.slice(0, 8).toUpperCase()}</p><p className="text-xs text-muted-foreground">{vendor.description || vendor.category}</p></div></div></td><td className="px-4 py-3"><span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">{vendor.category}</span></td><td className="px-4 py-3">{vendor.contactPerson}</td><td className="px-4 py-3">{vendor.email || '—'}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${vendor.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' : vendor.status === 'PENDING' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200' : vendor.status === 'ON_HOLD' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>{statusLabel[vendor.status]}</span></td><td className="px-4 py-3">{vendor.rating != null ? <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{Number(vendor.rating).toFixed(1)}</span> : <span className="text-muted-foreground">—</span>}</td><td className="px-4 py-3"><div className="flex items-center gap-1"><button title="View vendor" onClick={() => void openView(vendor)} className="rounded-lg p-2 hover:bg-muted"><Eye className="h-4 w-4" /></button>{canManage && <><button type="button" title={`Record purchase for ${vendor.vendorName}`} aria-label={`Record purchase for ${vendor.vendorName}`} onClick={() => openPurchase(vendor)} className="rounded-lg p-2 text-blue-700 hover:bg-blue-50"><Plus className="h-4 w-4" /></button><button title="Edit vendor" onClick={() => openEdit(vendor)} className="rounded-lg p-2 hover:bg-muted"><Pencil className="h-4 w-4" /></button><select aria-label={`Change ${vendor.vendorName} status`} value={vendor.status} disabled={busy} onChange={(e) => void changeStatus(vendor, e.target.value as VendorStatus)} className="max-w-24 rounded-md border border-border bg-background p-1 text-xs"><option value={vendor.status}>{statusLabel[vendor.status]}</option>{statuses.filter((s) => s !== vendor.status).map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}</select><button title="Delete vendor" onClick={() => void archive(vendor)} className="rounded-lg p-2 text-muted-foreground hover:bg-red-50 hover:text-red-700"><Trash2 className="h-4 w-4" /></button></>}</div></td></tr>)}</tbody></table></div>
        <div className="divide-y divide-border md:hidden">{loading ? Array.from({ length: 3 }, (_, i) => <div key={i} className="m-4 h-28 animate-pulse rounded-xl bg-muted" />) : items.map((vendor) => <article key={vendor.id} className="space-y-3 p-4"><div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">{vendor.vendorName.slice(0, 1).toUpperCase()}</span><div><h2 className="font-semibold">{vendor.vendorName}</h2><p className="text-xs text-muted-foreground">{vendor.category}</p></div></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{statusLabel[vendor.status]}</span></div><div className="text-sm"><p>{vendor.contactPerson}</p><p className="text-muted-foreground">{vendor.email || vendor.phone || 'No contact details'}</p></div><div className="flex gap-2"><button onClick={() => void openView(vendor)} className="rounded-lg border border-border px-3 py-2 text-sm"><Eye className="mr-1 inline h-4 w-4" />View</button>{canManage && <button onClick={() => openEdit(vendor)} className="rounded-lg border border-border px-3 py-2 text-sm"><Pencil className="mr-1 inline h-4 w-4" />Edit</button>}</div></article>)}</div>
        {!loading && items.length === 0 && <div className="px-6 py-14 text-center"><Building2 className="mx-auto h-9 w-9 text-muted-foreground" /><h2 className="mt-3 font-semibold">No vendors found</h2><p className="mt-1 text-sm text-muted-foreground">{search || status || category ? 'Adjust your filters and try again.' : 'Add a vendor to start building your supplier directory.'}</p>{canManage && !search && !status && !category && <button onClick={openCreate} className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Add Vendor</button>}</div>}
      </div>
      <div className="flex flex-col justify-between gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center"><p>Showing {total === 0 ? 0 : (page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} vendors</p><div className="flex items-center gap-2"><button aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-lg border border-border p-2 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button><span className="px-2">{page} / {pageCount}</span><button aria-label="Next page" disabled={page >= pageCount || loading} onClick={() => setPage((p) => Math.min(pageCount, p + 1))} className="rounded-lg border border-border p-2 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button></div></div>
    </section>

    {modal && modal !== 'purchase' && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(null); }}><section role="dialog" aria-modal="true" aria-labelledby="vendor-modal-title" className="my-6 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-card p-5 shadow-2xl sm:p-7"><div className="mb-5 flex items-start justify-between"><div><h2 id="vendor-modal-title" className="text-xl font-bold">{modal === 'create' ? 'Add Vendor' : modal === 'edit' ? 'Edit Vendor' : selected?.vendorName}</h2><p className="mt-1 text-sm text-muted-foreground">{modal === 'view' ? 'Vendor information and audit activity' : 'Vendor information is private to your organization.'}</p></div><button onClick={() => setModal(null)} aria-label="Close dialog" className="rounded-lg p-2 hover:bg-muted"><X className="h-5 w-5" /></button></div>
      {modal === 'view' && selected ? <div className="space-y-5"><dl className="grid gap-4 sm:grid-cols-2">{[['Vendor ID', selected.id.slice(0, 8).toUpperCase()], ['Category', selected.category], ['Contact', selected.contactPerson], ['Email', selected.email || '—'], ['Phone', selected.phone || '—'], ['Status', statusLabel[selected.status]], ['Tax ID', selected.taxId || '—'], ['Rating', selected.rating == null ? 'Not rated' : `${Number(selected.rating).toFixed(1)} / 5`], ['Address', selected.address || '—'], ['Created', new Date(selected.createdAt).toLocaleDateString()]].map(([k, v]) => <div key={k}><dt className="text-xs font-semibold uppercase text-muted-foreground">{k}</dt><dd className="mt-1 text-sm">{v}</dd></div>)}</dl><div className="grid gap-3 sm:grid-cols-3"><article className="rounded-xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Purchase count</p><p className="mt-1 text-lg font-semibold">{selected.purchaseCount ?? 0}</p></article><article className="rounded-xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Total spend</p><p className="mt-1 text-lg font-semibold">{formatCurrency(selected.totalSpend ?? 0, 'INR')}</p></article><article className="rounded-xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Last purchase</p><p className="mt-1 text-sm font-semibold">{selected.lastPurchaseDate ? new Date(selected.lastPurchaseDate).toLocaleDateString() : 'None'}</p></article></div>{canManage && <button type="button" onClick={() => openPurchase(selected)} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4"/>Record a purchase</button>}<div><h3 className="text-sm font-semibold">Purchase history</h3>{selected.purchases?.length ? <ul className="mt-2 divide-y divide-border rounded-xl border border-border">{selected.purchases.map((purchase) => <li key={purchase.id} className="flex flex-wrap justify-between gap-2 p-3 text-sm"><span><strong>{purchase.description}</strong><span className="ml-2 text-muted-foreground">{new Date(purchase.purchaseDate).toLocaleDateString()} · Qty {purchase.quantity} × {formatCurrency(purchase.unitPrice, 'INR')}{purchase.referenceNumber ? ` · Ref ${purchase.referenceNumber}` : ''}</span></span><strong>{formatCurrency(purchase.totalAmount, 'INR')}</strong></li>)}</ul> : <p className="mt-2 rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">No purchases recorded.</p>}</div><div><h3 className="text-sm font-semibold">Invoice / bill details</h3><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{selected.invoiceDetails || selected.description || 'None provided.'}</p></div><div><h3 className="text-sm font-semibold">Payment details</h3><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{selected.paymentDetails || selected.notes || 'None provided.'}</p></div><div><h3 className="text-sm font-semibold">Audit history</h3>{selected.audit?.length ? <ul className="mt-2 space-y-2">{selected.audit.map((entry) => <li key={entry.id} className="rounded-lg bg-muted/50 px-3 py-2 text-sm"><span className="font-medium">{entry.action.replace('vendor.', '')}</span><span className="text-muted-foreground"> · {entry.user ? `${entry.user.firstName} ${entry.user.lastName}` : 'System'} · {new Date(entry.createdAt).toLocaleString()}</span></li>)}</ul> : <p className="mt-1 text-sm text-muted-foreground">No audit entries.</p>}</div></div> : <form onSubmit={(e) => void submit(e)} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><Field label="Vendor name" required><input required minLength={2} maxLength={160} value={form.vendorName} onChange={(e) => setForm({ ...form, vendorName: e.target.value })} /></Field><Field label="Contact person" required><input required maxLength={160} value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></Field><Field label="Email"><input type="email" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field><Field label="Phone"><input type="tel" maxLength={40} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field><Field label="Category" required><input required maxLength={100} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field><Field label="Address"><input maxLength={500} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field><Field label="Payment terms"><input maxLength={120} value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} /></Field></div>{formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}<div className="flex justify-end gap-3 border-t border-border pt-4"><button type="button" onClick={() => setModal(null)} className="rounded-xl border border-border px-4 py-2.5 text-sm">Cancel</button><button disabled={busy} className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving…' : selected ? 'Save changes' : 'Add vendor'}</button></div></form>}
    </section></div>}
    {modal === 'purchase' && selected && canManage && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(null); }}><section role="dialog" aria-modal="true" aria-labelledby="purchase-modal-title" className="my-6 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-card p-5 shadow-2xl sm:p-7"><div className="mb-5 flex items-start justify-between"><div><h2 id="purchase-modal-title" className="text-xl font-bold">Record purchase</h2><p className="mt-1 text-sm text-muted-foreground">For {selected.vendorName}</p></div><button type="button" onClick={() => setModal(null)} aria-label="Close dialog" className="rounded-lg p-2 hover:bg-muted"><X className="h-5 w-5"/></button></div><form onSubmit={(e) => void recordPurchase(e)} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><Field label="Purchase title / item" required><input required maxLength={160} value={purchaseForm.title} onChange={(e) => setPurchaseForm({ ...purchaseForm, title: e.target.value })}/></Field><Field label="Purchase date" required><input required type="date" value={purchaseForm.purchaseDate} onChange={(e) => setPurchaseForm({ ...purchaseForm, purchaseDate: e.target.value })}/></Field><Field label="Amount" required><input required type="number" min="0.01" step="0.01" value={purchaseForm.amount} onChange={(e) => setPurchaseForm({ ...purchaseForm, amount: e.target.value })}/></Field><Field label="Invoice / bill reference"><input value={purchaseForm.referenceNumber} onChange={(e) => setPurchaseForm({ ...purchaseForm, referenceNumber: e.target.value })}/></Field><Field label="Payment status" required><select value={purchaseForm.paymentStatus} onChange={(e) => setPurchaseForm({ ...purchaseForm, paymentStatus: e.target.value })}>{['Unpaid', 'Paid', 'Overdue', 'Partially paid', 'Cancelled'].map((value) => <option key={value}>{value}</option>)}</select></Field><Field label="Payment method"><input value={purchaseForm.paymentMethod} onChange={(e) => setPurchaseForm({ ...purchaseForm, paymentMethod: e.target.value })}/></Field><Field label="Payment details"><input value={purchaseForm.paymentDetails} onChange={(e) => setPurchaseForm({ ...purchaseForm, paymentDetails: e.target.value })}/></Field><Field label="Description / notes"><textarea rows={3} value={purchaseForm.notes} onChange={(e) => setPurchaseForm({ ...purchaseForm, notes: e.target.value })}/></Field></div>{purchaseError && <p role="alert" className="text-sm text-red-600">{purchaseError}</p>}<div className="flex justify-end gap-3 border-t border-border pt-4"><button type="button" onClick={() => setModal(null)} className="rounded-xl border border-border px-4 py-2.5 text-sm">Cancel</button><button disabled={busy} className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving?' : 'Record purchase'}</button></div></form></section></div>}
  </div>;
}

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return <label className="block text-sm font-medium">{label}{required ? ' *' : ''}<div className="mt-1.5 [&>input]:h-10 [&>input]:w-full [&>input]:rounded-lg [&>input]:border [&>input]:border-border [&>input]:bg-background [&>input]:px-3 [&>input]:text-sm [&>input]:outline-none [&>input]:focus:ring-2 [&>input]:focus:ring-blue-500 [&>select]:h-10 [&>select]:w-full [&>select]:rounded-lg [&>select]:border [&>select]:border-border [&>select]:bg-background [&>select]:px-3 [&>textarea]:w-full [&>textarea]:rounded-lg [&>textarea]:border [&>textarea]:border-border [&>textarea]:bg-background [&>textarea]:p-3">{children}</div></label>;
}

function StatCard({ title, value, icon, tone, loading }: { title: string; value: number; icon: ReactNode; tone: 'blue' | 'green' | 'amber'; loading: boolean }) {
  const color = { blue: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300', green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300', amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' }[tone];
  return <article className={`rounded-2xl border border-border p-5 shadow-sm ${color}`}><div className="flex items-center justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/70 dark:bg-black/10">{icon}</span><span className="text-xs font-medium opacity-70">Current</span></div><p className="mt-5 text-3xl font-bold">{loading ? <span className="inline-block h-8 w-12 animate-pulse rounded bg-current/10" /> : value}</p><p className="mt-1 text-sm font-medium opacity-80">{title}</p></article>;
}
