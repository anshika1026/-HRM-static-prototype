'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft, Laptop } from 'lucide-react';
import { apiFetch } from '@/lib/http';

type Asset = { id: string; name: string; category: string; tagNumber: string; serialNumber?: string | null; condition: string; status: string; employeeId?: string | null; firstName?: string | null; lastName?: string | null; department?: string | null; purchaseDate?: string | null; warrantyExpiry?: string | null; assignedAt?: string | null };

export default function AssetDetails() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? '';
  const [asset, setAsset] = useState<Asset | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void apiFetch(`/assets/${encodeURIComponent(id)}`).then(async (response) => {
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message ?? `Unable to load asset (${response.status}).`);
      if (active) setAsset(body as Asset);
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load asset details.'); });
    return () => { active = false; };
  }, [id]);
  return <main className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
    <Link href="/assets" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"><ArrowLeft className="h-4 w-4"/>Back to assets</Link>
    {error ? <section role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">{error}</section> : !asset ? <div aria-busy="true" className="h-56 animate-pulse rounded-2xl bg-muted"/> : <>
      <header className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5"><span className="grid h-12 w-12 place-items-center rounded-xl bg-sky-100 text-sky-800"><Laptop className="h-6 w-6"/></span><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">Asset {asset.tagNumber}</p><h1 className="mt-1 text-2xl font-bold">{asset.name}</h1><p className="mt-1 text-sm text-muted-foreground">{asset.category} · {asset.status.replaceAll('_', ' ')}</p></div></header>
      <section className="rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Asset information</h2><dl className="mt-4 grid gap-4 sm:grid-cols-2">{[['Asset ID', asset.id], ['Serial number', asset.serialNumber ?? 'Not recorded'], ['Assigned employee', asset.employeeId ? `${asset.firstName ?? ''} ${asset.lastName ?? ''} · ${asset.employeeId}` : 'Unassigned'], ['Department', asset.department ?? 'Unassigned'], ['Purchase date', asset.purchaseDate ?? 'Not recorded'], ['Warranty expiry', asset.warrantyExpiry ?? 'Not recorded'], ['Status', asset.status.replaceAll('_', ' ')], ['Condition', asset.condition.replaceAll('_', ' ')], ['Assigned on', asset.assignedAt ? new Date(asset.assignedAt).toLocaleDateString() : 'Not assigned']].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-medium">{value}</dd></div>)}</dl></section>
    </>}
  </main>;
}
