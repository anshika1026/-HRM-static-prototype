'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, HelpCircle, Users, X } from 'lucide-react';
import { subscriptionPlans } from '@/lib/prototype-data';
import { formatCurrency } from '@/lib/currency';

const storageKey = 'peoplepilot-demo-subscription-selection-v2';
type Plan = typeof subscriptionPlans[number];
type SavedSelection = { planKey: string; at: string; addOnUsers?: number };
type FeatureRow = { label: string; module?: string; entitlement?: keyof Plan['entitlements']; limit?: boolean };
const features: FeatureRow[] = [
  { label: 'Employee profile management', module: 'employees' },
  { label: 'Employee documents', module: 'documents', entitlement: 'advancedDocuments' },
  { label: 'Attendance tracking', module: 'attendance' },
  { label: 'Image attendance checks', entitlement: 'attendanceImageCapture' },
  { label: 'Location attendance checks', entitlement: 'attendanceLocationRequired' },
  { label: 'Leave management', module: 'leave' },
  { label: 'Advanced leave controls', entitlement: 'advancedLeaveManagement' },
  { label: 'Payroll processing', module: 'payroll' },
  { label: 'Detailed payslips', entitlement: 'detailedPayslips' },
  { label: 'Recruitment tracking', module: 'recruitment' },
  { label: 'HR and admin dashboard', module: 'dashboard' },
  { label: 'Role-based user access', module: 'settings' },
  { label: 'HR reports and settings', module: 'reports' },
  { label: 'AI reporting chatbot', entitlement: 'aiChatbot' },
  { label: 'Vendor management', module: 'vendors' },
  { label: 'Projects and tasks', module: 'projects' },
  { label: 'Asset management', entitlement: 'assetManagement' },
  { label: 'Employee helpdesk', entitlement: 'employeeHelpdesk' },
  { label: 'Training and development', entitlement: 'trainingDevelopment' },
  { label: 'Advanced analytics', entitlement: 'advancedAnalytics' },
  { label: 'Onboarding and engagement', module: 'onboarding-offboarding' },
];
const formatPrice = (minor: number) => formatCurrency(minor / 100, 'INR');
const monthly = (plan: Plan) => plan.prices.find((price) => price.billingInterval === 'MONTHLY')!;
const yearly = (plan: Plan) => plan.prices.find((price) => price.billingInterval === 'YEARLY')!;

export default function SubscriptionPage() {
  const [saved, setSaved] = useState<SavedSelection | null>(null);
  const [selectedPlanKey, setSelectedPlanKey] = useState('enterprise');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const selectedPlan = subscriptionPlans.find((plan) => plan.key === selectedPlanKey) ?? subscriptionPlans[1];
  const addOnPrice = selectedPlan.entitlements.perUserMonthlyFeeMinor;
  const addOnTotal = addOnPrice * quantity;
  const rows = useMemo(() => subscriptionPlans.map((plan) => ({ plan, month: monthly(plan), year: yearly(plan), savings: Math.max(0, monthly(plan).amountMinor * 12 - yearly(plan).amountMinor) })), []);

  useEffect(() => {
    try { const value = window.localStorage.getItem(storageKey); if (value) setSaved(JSON.parse(value) as SavedSelection); } catch { setError('Saved demo subscription state could not be read.'); }
  }, []);

  const saveSelection = (selection: SavedSelection) => {
    setBusy(true); setMessage(''); setError('');
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(selection));
      setSaved(selection);
      const plan = subscriptionPlans.find((item) => item.key === selection.planKey)!;
      setMessage(selection.addOnUsers ? `Demo add-on saved: ${selection.addOnUsers} user(s) on ${plan.name}. No payment was taken.` : `Demo plan selection saved: ${plan.name}. No payment was taken.`);
    } catch { setError('This browser could not save the demo subscription selection.'); }
    finally { setBusy(false); }
  };

  const valueFor = (plan: Plan, row: FeatureRow) => {
    if (row.limit) return plan.entitlements.maxEmployees;
    if (row.module) return plan.entitlements.modules.some((key) => key === row.module);
    if (row.entitlement) return plan.entitlements[row.entitlement];
    return false;
  };
  const displayFeature = (plan: Plan, row: FeatureRow) => {
    if (row.label === 'Employee documents') {
      return plan.entitlements.documentCategoryLimit === 'all'
        ? 'All available document categories/types (10–15)'
        : '2 document categories/types';
    }
    const value = valueFor(plan, row);
    if (row.label === 'Location attendance checks') return value ? 'Required' : 'Not required';
    return value ? 'Included' : 'Not included';
  };

  return <main className="mx-auto max-w-7xl space-y-7">
    <header><p className="text-xs font-semibold uppercase tracking-wider text-primary">Subscription overview</p><h1 className="mt-1 text-2xl font-bold">Choose a plan</h1><p className="mt-2 max-w-3xl text-sm text-muted-foreground">Compare the configured PeoplePilot plans and simulate a local subscription choice. This prototype does not open checkout or charge money.</p></header>
    {message && <div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><span>{message}</span><button type="button" onClick={() => setMessage('')} aria-label="Dismiss message"><X className="h-4 w-4"/></button></div>}{error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    <section aria-label="Subscription options" className="grid gap-5 lg:grid-cols-3">
      {rows.map(({ plan, month, year, savings }) => <article key={plan.key} className={`relative flex flex-col rounded-2xl border bg-card p-6 shadow-sm ${plan.key === 'enterprise' ? 'border-primary/60 ring-1 ring-primary/15' : 'border-border'}`}>
        <div className="flex items-start justify-between gap-3"><div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${plan.key === 'enterprise' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{plan.label}</span><h2 className="mt-3 text-xl font-bold">{plan.name}</h2></div>{plan.key === 'enterprise' && <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground">Premium</span>}</div>
        <p className="mt-2 min-h-10 text-sm text-muted-foreground">{plan.description}</p>
        <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Monthly</p><p className="mt-1 text-xl font-bold">{formatPrice(month.amountMinor)}</p></div><div className="rounded-xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Annual</p><p className="mt-1 text-xl font-bold">{formatPrice(year.amountMinor)}</p></div></div>
        <p className="mt-2 text-xs font-medium text-emerald-700">Yearly savings: {formatPrice(savings)} compared with 12 monthly payments</p>
        <dl className="mt-5 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-xs text-muted-foreground">Employee limit</dt><dd className="mt-1 font-semibold">{plan.entitlements.maxEmployees}</dd></div><div><dt className="text-xs text-muted-foreground">User limit</dt><dd className="mt-1 font-semibold">{plan.entitlements.maxUsers}</dd></div><div><dt className="text-xs text-muted-foreground">Department limit</dt><dd className="mt-1 font-semibold">{'maxDepartments' in plan.entitlements ? plan.entitlements.maxDepartments : 'No configured cap'}</dd></div><div><dt className="text-xs text-muted-foreground">Add-on user</dt><dd className="mt-1 font-semibold">{formatPrice(plan.entitlements.perUserMonthlyFeeMinor)} / month</dd></div></dl>
        <ul className="mt-5 space-y-2 text-sm">{plan.entitlements.modules.slice(0, 7).map((module) => <li key={module} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-emerald-600"/>{features.find((feature) => feature.module === module)?.label ?? module}</li>)}</ul>
        <button type="button" disabled={busy} onClick={() => saveSelection({ planKey: plan.key, at: new Date().toISOString() })} className="mt-auto pt-6"><span className="block rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90">Subscribe</span></button>
      </article>)}
      <article className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-sm"><span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><Users className="h-5 w-5"/></span><h2 className="mt-3 text-xl font-bold">Add-on User</h2><p className="mt-2 min-h-10 text-sm text-muted-foreground">Increase registered user capacity while keeping the selected plan&apos;s employee and module entitlements.</p><label className="mt-4 block text-sm font-medium">Plan for add-on pricing<select value={selectedPlan.key} onChange={(event) => setSelectedPlanKey(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3">{subscriptionPlans.map((plan) => <option value={plan.key} key={plan.key}>{plan.name} ? {formatPrice(plan.entitlements.perUserMonthlyFeeMinor)} / user / month</option>)}</select></label><label className="mt-4 block text-sm font-medium">Additional users<input type="number" min="1" max="10000" value={quantity} onChange={(event) => setQuantity(Math.min(10000, Math.max(1, Number(event.target.value) || 1)))} className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3"/></label><dl className="mt-4 space-y-2 rounded-xl bg-muted/50 p-4 text-sm"><div className="flex justify-between gap-3"><dt>Price per user</dt><dd className="font-semibold">{formatPrice(addOnPrice)} / month</dd></div><div className="flex justify-between gap-3"><dt>Current plan user limit</dt><dd className="font-semibold">{selectedPlan.entitlements.maxUsers}</dd></div><div className="flex justify-between gap-3"><dt>Employee limit remains</dt><dd className="font-semibold">{selectedPlan.entitlements.maxEmployees}</dd></div><div className="flex justify-between gap-3 border-t border-border pt-2"><dt className="font-semibold">Monthly add-on total</dt><dd className="font-bold">{formatPrice(addOnTotal)}</dd></div></dl><button type="button" disabled={busy} onClick={() => saveSelection({ planKey: selectedPlan.key, at: new Date().toISOString(), addOnUsers: quantity })} className="mt-auto pt-5"><span className="block rounded-xl border border-primary px-4 py-3 text-sm font-semibold text-primary hover:bg-primary/5">Subscribe</span></button></article>
    </section>
    {saved && <p className="rounded-xl bg-muted p-4 text-sm">Saved local demo selection: <strong>{subscriptionPlans.find((plan) => plan.key === saved.planKey)?.name}</strong>{saved.addOnUsers ? ` ? ${saved.addOnUsers} add-on users` : ''} ? persisted in this browser.</p>}
    <section className="overflow-hidden rounded-2xl border border-border bg-card"><header className="p-5"><h2 className="text-lg font-bold">Professional vs Enterprise</h2><p className="mt-1 text-sm text-muted-foreground">Features and limits follow the current staging plan configuration mirrored in static fixtures.</p></header><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-muted/50"><tr><th className="p-3">Feature</th>{subscriptionPlans.map((plan) => <th key={plan.key} className="p-3">{plan.name}</th>)}</tr></thead><tbody className="divide-y divide-border"><tr><th className="p-3 font-medium">Employee limit</th>{subscriptionPlans.map((plan) => <td key={plan.key} className="p-3">{plan.entitlements.maxEmployees}</td>)}</tr><tr><th className="p-3 font-medium">Registered user limit</th>{subscriptionPlans.map((plan) => <td key={plan.key} className="p-3">{plan.entitlements.maxUsers}</td>)}</tr><tr><th className="p-3 font-medium">Departments</th>{subscriptionPlans.map((plan) => <td key={plan.key} className="p-3">{plan.entitlements.maxDepartments}</td>)}</tr>{features.map((feature) => <tr key={feature.label}><th className="p-3 font-medium">{feature.label}</th>{subscriptionPlans.map((plan) => { const value = displayFeature(plan, feature); return <td key={plan.key} className="p-3">{value === 'Included' ? <span className="inline-flex items-center gap-1 font-medium text-emerald-700"><Check aria-hidden="true" className="h-4 w-4"/><span>Included</span></span> : value === 'Not included' ? <span className="inline-flex items-center gap-1 font-medium text-red-600"><X aria-hidden="true" className="h-4 w-4"/><span>Not included</span></span> : <span className="font-medium">{value}</span>}</td>; })}</tr>)}</tbody></table></div><p className="flex items-start gap-2 p-4 text-xs text-muted-foreground"><HelpCircle className="h-4 w-4 shrink-0"/>Plan selections and add-on quantities are stored only in local browser state. The prototype does not contact checkout or a payment provider.</p></section>
  </main>;
}
