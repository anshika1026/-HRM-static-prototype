'use client';

import { useEffect, useMemo, useState } from 'react';

type Value = string | number | boolean;
type Draft = Record<string, Value | Record<string, unknown>[]>;
type Props = { section: string; userId: string; organizationId?: string; scope: 'personal' | 'organization'; canEdit: boolean };
type Field = { key: string; label: string; type?: 'text' | 'number' | 'email' | 'url' | 'date' | 'textarea' | 'select' | 'checkbox'; options?: string[]; min?: number; max?: number; help?: string; disabled?: boolean };
type ListConfig = { key: string; title: string; label: string; fields: Field[]; initial: Record<string, unknown>[] };

const defaults: Record<string, Draft> = {
  'Notifications': { emailNotifications: true, inAppNotifications: true, leaveUpdates: true, attendanceUpdates: true, payrollNotifications: true, taskNotifications: true, announcementNotifications: true },
  'Connected Apps': {},
  'SEO Settings': { websiteTitle: 'Suryatech Industries | PeoplePilot', metaDescription: 'People operations workspace for Suryatech Industries Pvt Ltd.', metaKeywords: 'HRM, people operations, Suryatech', canonicalUrl: 'https://suryatech.example/', robotsIndexing: false, openGraphTitle: 'Suryatech Industries', openGraphDescription: 'People operations workspace.' },
  'Localization': { country: 'India', timeZone: 'Asia/Kolkata', dateFormat: 'DD/MM/YYYY', timeFormat: '12-hour', firstDayOfWeek: 'Monday', currency: 'INR' },
  'Prefixes': { employeePrefix: 'EMP', departmentPrefix: 'DEPT', designationPrefix: 'DES', leavePrefix: 'LEAVE', invoicePrefix: 'INV', payrollPrefix: 'PAY', attendancePrefix: 'ATT' },
  'Preferences': { defaultLandingPage: 'Dashboard', defaultDashboard: 'Role dashboard', tableDensity: 'Comfortable', rowsPerPage: 25, defaultDateRange: 'This month', confirmBeforeDelete: true },
  'Language': { language: 'English', translationsNotice: 'English is fully supported. Additional language translations are partial and are not enabled.' },
  'App Settings': { applicationName: 'PeoplePilot HRM & Payroll', applicationLogo: 'PeoplePilot sidebar product logo (fixed)', defaultLandingPage: 'Role dashboard', defaultLanguage: 'English', defaultTimeZone: 'Asia/Kolkata', sessionTimeout: 30, dateFormat: 'DD/MM/YYYY', timeFormat: '12-hour', appVersion: '1.0.0-demo', maintenanceMode: false },
  'Authentication Settings': { minimumPasswordLength: 12, requireUppercase: true, requireLowercase: true, requireNumber: true, requireSpecialCharacter: true, passwordExpiryDays: 0, twoFactorEnabled: false, sessionTimeout: 30, rememberMeEnabled: true },
  'Approval Settings': { leaveEnabled: true, leaveLevels: 2, expenseEnabled: true, expenseLevels: 2, attendanceCorrectionEnabled: true, attendanceCorrectionLevels: 1, payrollEnabled: true, payrollLevels: 2, primaryApprover: 'Reporting manager', finalApprover: 'HR Manager' },
  'Custom Fields': { customFields: [
    { id: 'field-employee-location', name: 'workLocation', label: 'Work location', type: 'Dropdown', required: false, active: true, module: 'Employees', options: 'Office, Hybrid, Remote' },
    { id: 'field-emergency-contact', name: 'emergencyContact', label: 'Emergency contact', type: 'Text', required: false, active: true, module: 'Employees', options: '' },
  ] },
  'Salary Settings': { defaultCurrency: 'INR', calculationMethod: 'Monthly gross', payFrequency: 'Monthly', paymentDay: 1, allowances: 'House rent, transport', deductions: 'Provident fund, tax', overtimeEnabled: false, overtimeMultiplier: 1.5, taxDeductionEnabled: true, taxRate: 10 },
  'Invoice Settings': { invoicePrefix: 'INV', invoiceNumberFormat: 'INV-{YYYY}-{0000}', paymentTerms: 'Net 30', dueDays: 30, taxIncluded: false, footer: 'Thank you for your business.' },
  'Leave Type': { leaveTypes: [
    { id: 'leave-earned', name: 'Earned Leave', code: 'EL', description: 'Planned annual leave.', annualAllocation: 18, carryForward: true, paid: true, active: true },
    { id: 'leave-casual', name: 'Casual Leave', code: 'CL', description: 'Short personal leave.', annualAllocation: 12, carryForward: false, paid: true, active: true },
    { id: 'leave-sick', name: 'Sick Leave', code: 'SL', description: 'Health related absence.', annualAllocation: 10, carryForward: false, paid: true, active: true },
  ] },
  'Payment Gateways': { gateways: [
    { id: 'gateway-stripe', name: 'Stripe', status: 'Disabled', mode: 'Test', apiKey: '******** (demo only)', enabled: false },
    { id: 'gateway-razorpay', name: 'Razorpay', status: 'Disabled', mode: 'Test', apiKey: '******** (demo only)', enabled: false },
  ] },
  'Tax Rates': { taxRates: [
    { id: 'tax-gst', name: 'GST demo', rate: 18, description: 'Illustrative GST rate; not tax advice.', country: 'India', active: true },
    { id: 'tax-tds', name: 'TDS demo', rate: 10, description: 'Illustrative withholding rate.', country: 'India', active: true },
  ] },
  'Currencies': { currencies: [
    { id: 'currency-inr', name: 'Indian Rupee', code: 'INR', symbol: 'â‚¹', exchangeRate: 1, isDefault: true, active: true },
    { id: 'currency-usd', name: 'US Dollar', code: 'USD', symbol: '$', exchangeRate: 0.012, isDefault: false, active: true },
  ] },
};

const listConfigs: Record<string, ListConfig> = {
  'Custom Fields': { key: 'customFields', title: 'Custom fields', label: 'custom field', initial: defaults['Custom Fields']!.customFields as Record<string, unknown>[], fields: [
    { key: 'name', label: 'Field name' }, { key: 'label', label: 'Field label' }, { key: 'type', label: 'Field type', type: 'select', options: ['Text','Number','Date','Dropdown','Checkbox'] }, { key: 'module', label: 'Applicable module', type: 'select', options: ['Employees','Leave','Attendance','Payroll'] }, { key: 'required', label: 'Required', type: 'checkbox' }, { key: 'active', label: 'Active', type: 'checkbox' }, { key: 'options', label: 'Dropdown options (comma separated)', help: 'Used when Field type is Dropdown.' },
  ] },
  'Leave Type': { key: 'leaveTypes', title: 'Leave types', label: 'leave type', initial: defaults['Leave Type']!.leaveTypes as Record<string, unknown>[], fields: [
    { key: 'name', label: 'Leave type name' }, { key: 'code', label: 'Leave code' }, { key: 'description', label: 'Description', type: 'textarea' }, { key: 'annualAllocation', label: 'Annual allocation (days)', type: 'number', min: 0, max: 365 }, { key: 'carryForward', label: 'Carry forward', type: 'checkbox' }, { key: 'paid', label: 'Paid leave', type: 'checkbox' }, { key: 'active', label: 'Active', type: 'checkbox' },
  ] },
  'Payment Gateways': { key: 'gateways', title: 'Payment gateways', label: 'gateway', initial: defaults['Payment Gateways']!.gateways as Record<string, unknown>[], fields: [
    { key: 'name', label: 'Gateway name' }, { key: 'status', label: 'Connection status', type: 'select', options: ['Disabled','Enabled (demo only)'] }, { key: 'mode', label: 'Mode', type: 'select', options: ['Test','Live'] }, { key: 'enabled', label: 'Enabled', type: 'checkbox' }, { key: 'apiKey', label: 'API key (masked demo placeholder)', disabled: true, help: 'No credentials are collected or stored.' },
  ] },
  'Tax Rates': { key: 'taxRates', title: 'Tax rates', label: 'tax rate', initial: defaults['Tax Rates']!.taxRates as Record<string, unknown>[], fields: [
    { key: 'name', label: 'Tax name' }, { key: 'rate', label: 'Tax rate (%)', type: 'number', min: 0, max: 100 }, { key: 'description', label: 'Description', type: 'textarea' }, { key: 'country', label: 'Applicable country' }, { key: 'active', label: 'Active', type: 'checkbox' },
  ] },
  'Currencies': { key: 'currencies', title: 'Currencies', label: 'currency', initial: defaults.Currencies!.currencies as Record<string, unknown>[], fields: [
    { key: 'name', label: 'Currency name' }, { key: 'code', label: 'Currency code' }, { key: 'symbol', label: 'Currency symbol' }, { key: 'exchangeRate', label: 'Exchange rate (relative to INR demo)', type: 'number', min: 0 }, { key: 'isDefault', label: 'Default currency', type: 'checkbox' }, { key: 'active', label: 'Active', type: 'checkbox' },
  ] },
};

const sectionFields: Record<string, Field[]> = {
  'Notifications': [
    { key: 'emailNotifications', label: 'Email notifications', type: 'checkbox' }, { key: 'inAppNotifications', label: 'In-app notifications', type: 'checkbox' }, { key: 'leaveUpdates', label: 'Leave updates', type: 'checkbox' }, { key: 'attendanceUpdates', label: 'Attendance updates', type: 'checkbox' }, { key: 'payrollNotifications', label: 'Payroll notifications', type: 'checkbox' }, { key: 'taskNotifications', label: 'Task notifications', type: 'checkbox' }, { key: 'announcementNotifications', label: 'Announcement notifications', type: 'checkbox' },
  ],
  'SEO Settings': [
    { key: 'websiteTitle', label: 'Website title' }, { key: 'metaDescription', label: 'Meta description', type: 'textarea' }, { key: 'metaKeywords', label: 'Meta keywords' }, { key: 'canonicalUrl', label: 'Canonical URL', type: 'url' }, { key: 'robotsIndexing', label: 'Allow search engine indexing', type: 'checkbox' }, { key: 'openGraphTitle', label: 'Open Graph title' }, { key: 'openGraphDescription', label: 'Open Graph description', type: 'textarea' },
  ],
  'Localization': [
    { key: 'country', label: 'Country', type: 'select', options: ['India','United States','United Kingdom','Singapore'] }, { key: 'timeZone', label: 'Time zone', type: 'select', options: ['Asia/Kolkata','UTC','America/New_York','Europe/London','Asia/Singapore'] }, { key: 'dateFormat', label: 'Date format', type: 'select', options: ['DD/MM/YYYY','MM/DD/YYYY','YYYY-MM-DD'] }, { key: 'timeFormat', label: 'Time format', type: 'select', options: ['12-hour','24-hour'] }, { key: 'firstDayOfWeek', label: 'First day of week', type: 'select', options: ['Monday','Sunday','Saturday'] }, { key: 'currency', label: 'Currency', type: 'select', options: ['INR','USD','GBP','SGD'] },
  ],
  'Prefixes': [
    { key: 'employeePrefix', label: 'Employee ID prefix' }, { key: 'departmentPrefix', label: 'Department ID prefix' }, { key: 'designationPrefix', label: 'Designation ID prefix' }, { key: 'leavePrefix', label: 'Leave ID prefix' }, { key: 'invoicePrefix', label: 'Invoice ID prefix' }, { key: 'payrollPrefix', label: 'Payroll ID prefix' }, { key: 'attendancePrefix', label: 'Attendance ID prefix' },
  ],
  'Preferences': [
    { key: 'defaultLandingPage', label: 'Default landing page', type: 'select', options: ['Dashboard','Attendance','My Profile'] }, { key: 'defaultDashboard', label: 'Default dashboard', type: 'select', options: ['Role dashboard','Personal dashboard'] }, { key: 'tableDensity', label: 'Table density', type: 'select', options: ['Compact','Comfortable','Spacious'] }, { key: 'rowsPerPage', label: 'Rows per page', type: 'number', min: 5, max: 100 }, { key: 'defaultDateRange', label: 'Default date range', type: 'select', options: ['This week','This month','This quarter','This year'] }, { key: 'confirmBeforeDelete', label: 'Confirm before delete', type: 'checkbox' },
  ],
  'Language': [ { key: 'language', label: 'Language', type: 'select', options: ['English'] }, ],
  'App Settings': [
    { key: 'applicationName', label: 'Application name' }, { key: 'applicationLogo', label: 'Application logo', disabled: true, help: 'Product identity is fixed to PeoplePilot in this prototype.' }, { key: 'defaultLandingPage', label: 'Default landing page', type: 'select', options: ['Role dashboard','Dashboard','Employee dashboard'] }, { key: 'defaultLanguage', label: 'Default language', type: 'select', options: ['English'] }, { key: 'defaultTimeZone', label: 'Default time zone', type: 'select', options: ['Asia/Kolkata','UTC','America/New_York','Europe/London'] }, { key: 'sessionTimeout', label: 'Session timeout (minutes)', type: 'number', min: 5, max: 1440 }, { key: 'dateFormat', label: 'Date format', type: 'select', options: ['DD/MM/YYYY','MM/DD/YYYY','YYYY-MM-DD'] }, { key: 'timeFormat', label: 'Time format', type: 'select', options: ['12-hour','24-hour'] }, { key: 'appVersion', label: 'App version', disabled: true }, { key: 'maintenanceMode', label: 'Maintenance mode (demo only)', type: 'checkbox', help: 'This preference does not affect access or take the application offline.' },
  ],
  'Authentication Settings': [
    { key: 'minimumPasswordLength', label: 'Password minimum length', type: 'number', min: 8, max: 128 }, { key: 'requireUppercase', label: 'Require uppercase letter', type: 'checkbox' }, { key: 'requireLowercase', label: 'Require lowercase letter', type: 'checkbox' }, { key: 'requireNumber', label: 'Require number', type: 'checkbox' }, { key: 'requireSpecialCharacter', label: 'Require special character', type: 'checkbox' }, { key: 'passwordExpiryDays', label: 'Password expiry (days, 0 disables)', type: 'number', min: 0, max: 365 }, { key: 'twoFactorEnabled', label: 'Two-factor authentication policy (demo only)', type: 'checkbox' }, { key: 'sessionTimeout', label: 'Session timeout (minutes)', type: 'number', min: 5, max: 1440 }, { key: 'rememberMeEnabled', label: 'Remember me', type: 'checkbox' },
  ],
  'Approval Settings': [
    { key: 'leaveEnabled', label: 'Leave approval workflow enabled', type: 'checkbox' }, { key: 'leaveLevels', label: 'Leave approval levels', type: 'number', min: 1, max: 5 }, { key: 'expenseEnabled', label: 'Expense approval workflow enabled', type: 'checkbox' }, { key: 'expenseLevels', label: 'Expense approval levels', type: 'number', min: 1, max: 5 }, { key: 'attendanceCorrectionEnabled', label: 'Attendance correction approval enabled', type: 'checkbox' }, { key: 'attendanceCorrectionLevels', label: 'Attendance correction approval levels', type: 'number', min: 1, max: 5 }, { key: 'payrollEnabled', label: 'Payroll approval workflow enabled', type: 'checkbox' }, { key: 'payrollLevels', label: 'Payroll approval levels', type: 'number', min: 1, max: 5 }, { key: 'primaryApprover', label: 'Primary approver', type: 'select', options: ['Reporting manager','HR Manager','Organization Admin'] }, { key: 'finalApprover', label: 'Final approver', type: 'select', options: ['HR Manager','Organization Admin','Finance'] },
  ],
  'Salary Settings': [
    { key: 'defaultCurrency', label: 'Default currency', type: 'select', options: ['INR','USD','GBP','SGD'] }, { key: 'calculationMethod', label: 'Salary calculation method', type: 'select', options: ['Monthly gross','Annual CTC','Hourly'] }, { key: 'payFrequency', label: 'Pay frequency', type: 'select', options: ['Monthly','Semi-monthly','Weekly'] }, { key: 'paymentDay', label: 'Payment day of month', type: 'number', min: 1, max: 31 }, { key: 'allowances', label: 'Allowances', type: 'textarea' }, { key: 'deductions', label: 'Deductions', type: 'textarea' }, { key: 'overtimeEnabled', label: 'Overtime enabled', type: 'checkbox' }, { key: 'overtimeMultiplier', label: 'Overtime multiplier', type: 'number', min: 1, max: 5 }, { key: 'taxDeductionEnabled', label: 'Tax deduction enabled', type: 'checkbox' }, { key: 'taxRate', label: 'Demo tax deduction rate (%)', type: 'number', min: 0, max: 100 },
  ],
  'Invoice Settings': [
    { key: 'invoicePrefix', label: 'Invoice prefix' }, { key: 'invoiceNumberFormat', label: 'Invoice number format' }, { key: 'paymentTerms', label: 'Default payment terms', type: 'select', options: ['Due on receipt','Net 15','Net 30','Net 60'] }, { key: 'dueDays', label: 'Invoice due days', type: 'number', min: 0, max: 365 }, { key: 'taxIncluded', label: 'Tax included', type: 'checkbox' }, { key: 'footer', label: 'Invoice footer', type: 'textarea' },
  ],
};

const connectedAppDefaults = [
  { id: 'calendar', name: 'Google Calendar', detail: 'Calendar sync is unavailable until an integration provider is configured.', connected: false },
  { id: 'slack', name: 'Slack', detail: 'Team messaging integration demo state.', connected: false },
  { id: 'github', name: 'GitHub', detail: 'Project link integration demo state.', connected: false },
  { id: 'gmail', name: 'Gmail', detail: 'Mail integration is unavailable until a provider is configured.', connected: false },
  { id: 'google-meet', name: 'Google Meet', detail: 'Schedule video interviews with a demo Meet link. No Google account is connected.', connected: false },
  { id: 'zoom', name: 'Zoom', detail: 'Schedule video interviews with a demo Zoom link. No Zoom account is connected.', connected: false },
];

function getDefaults(section: string): Draft {
  if (section === 'Connected Apps') return { apps: connectedAppDefaults };
  return defaults[section] ?? {};
}

function storageKey({ section, userId, organizationId, scope }: Pick<Props, 'section' | 'userId' | 'organizationId' | 'scope'>) {
  const owner = scope === 'personal' ? `user:${userId}` : `organization:${organizationId ?? 'demo'}`;
  return `hrm-settings-v1:${owner}:${section.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function readStored(section: string, key: string): Draft {
  const initial = getDefaults(section);
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? 'null');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return structuredClone(initial);
    const saved = value as Record<string, unknown>;
    const next: Draft = { ...structuredClone(initial) };
    for (const [name, fallback] of Object.entries(initial)) {
      const candidate = saved[name];
      if (Array.isArray(fallback)) {
        if (Array.isArray(candidate) && candidate.every((item) => item && typeof item === 'object' && !Array.isArray(item))) next[name] = candidate as Record<string, unknown>[];
      } else if (typeof candidate === typeof fallback) next[name] = candidate as Value;
    }
    return next;
  } catch { return structuredClone(initial); }
}

function freshItem(config: ListConfig) {
  const item: Record<string, unknown> = { id: `${config.key}-${Date.now()}` };
  for (const field of config.fields) item[field.key] = field.type === 'checkbox' ? false : field.type === 'number' ? 0 : field.options?.[0] ?? '';
  return item;
}

export function SettingsWorkbench({ section, userId, organizationId, scope, canEdit }: Props) {
  const key = useMemo(() => storageKey({ section, userId, organizationId, scope }), [section, userId, organizationId, scope]);
  const [draft, setDraft] = useState<Draft>(() => getDefaults(section));
  const [saved, setSaved] = useState<Draft>(() => getDefaults(section));
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const fieldList = sectionFields[section] ?? [];
  const listConfig = listConfigs[section];

  useEffect(() => {
    const value = readStored(section, key);
    setDraft(value); setSaved(value); setLoading(false); setError(''); setNotice('');
  }, [key, section]);

  const update = (name: string, value: Value) => setDraft((current) => ({ ...current, [name]: value }));
  const updateList = (name: string, updater: (rows: Record<string, unknown>[]) => Record<string, unknown>[]) => setDraft((current) => ({ ...current, [name]: updater(Array.isArray(current[name]) ? current[name] as Record<string, unknown>[] : []) }));

  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setNotice('');
    if (!canEdit) { setError('This section is read-only for your role.'); return; }
    for (const field of fieldList) {
      const value = draft[field.key];
      if (field.type === 'number' && (typeof value !== 'number' || !Number.isFinite(value) || (field.min !== undefined && value < field.min) || (field.max !== undefined && value > field.max))) {
        setError(`${field.label} must be between ${field.min ?? 0} and ${field.max ?? 'the allowed maximum'}.`); return;
      }
      if (field.type === 'url' && typeof value === 'string' && value && !/^https?:\/\//i.test(value)) { setError(`${field.label} must start with http:// or https://.`); return; }
      if (!field.type || field.type === 'text' || field.type === 'email' || field.type === 'textarea' || field.type === 'url') {
        if (!field.disabled && typeof value === 'string' && !value.trim()) { setError(`${field.label} is required.`); return; }
      }
    }
    try {
      window.localStorage.setItem(key, JSON.stringify(draft)); setSaved(structuredClone(draft)); setNotice('Saved in this browserâ€™s demo workspace.');
    } catch { setError('Unable to save. Browser storage may be unavailable or full.'); }
  };

  const cancel = () => { setDraft(structuredClone(saved)); setError(''); setNotice('Unsaved changes discarded.'); };
  const reset = () => { const value = structuredClone(getDefaults(section)); setDraft(value); setError(''); setNotice('Demo defaults restored. Save to keep these values.'); };

  if (loading) return <section aria-busy="true" className="rounded-2xl border border-border bg-card p-6"><div className="h-5 w-40 animate-pulse rounded bg-muted"/><div className="mt-5 h-44 animate-pulse rounded bg-muted"/></section>;

  if (section === 'Connected Apps') {
    const apps = (draft.apps as Record<string, unknown>[] | undefined) ?? connectedAppDefaults;
    return <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <header className="border-b border-border pb-3"><h2 className="text-lg font-semibold">Connected Apps</h2><p className="mt-1 text-sm text-muted-foreground">Connection indicators below are saved demo preferences only. No external service is connected.</p></header>
      {notice && <p role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">{notice}</p>}
      {error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">{apps.map((app) => <article key={String(app.id)} className="rounded-xl border border-border p-4"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3"><span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-lg bg-muted font-semibold">{String(app.name).slice(0,1)}</span><div><h3 className="font-semibold">{String(app.name)}</h3><p className="mt-1 text-sm text-muted-foreground">{String(app.detail)}</p></div></div><span className="rounded-full bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">{app.connected ? 'Connected (demo)' : 'Not connected'}</span></div><button type="button" disabled={!canEdit} onClick={() => updateList('apps', (rows) => rows.map((row) => row.id === app.id ? { ...row, connected: !row.connected } : row))} className="mt-4 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50">{app.connected ? 'Disconnect demo state' : 'Connect demo state'}</button></article>)}</div>
      <div className="flex justify-end gap-3 border-t border-border pt-4"><button type="button" onClick={cancel} className="rounded-lg border border-border px-4 py-2 text-sm">Cancel</button><button type="button" disabled={!canEdit} onClick={() => { try { window.localStorage.setItem(key, JSON.stringify(draft)); setSaved(structuredClone(draft)); setNotice('Demo connection preferences saved in this browser.'); setError(''); } catch { setError('Unable to save in browser storage.'); } }} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">Save</button></div>
    </section>;
  }

  if (listConfig) {
    const rows = (draft[listConfig.key] as Record<string, unknown>[] | undefined) ?? listConfig.initial;
    return <form onSubmit={save} className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3"><div><h2 className="text-lg font-semibold">{listConfig.title}</h2><p className="mt-1 text-sm text-muted-foreground">These are illustrative prototype values, saved only in this browser.</p></div><button type="button" disabled={!canEdit} onClick={() => updateList(listConfig.key, (current) => [...current, freshItem(listConfig)])} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50">Add {listConfig.label}</button></header>
      {error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">{error}</p>}{notice && <p role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">{notice}</p>}
      <div className="space-y-4">{rows.map((row, index) => <fieldset key={String(row.id ?? index)} className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-2 lg:grid-cols-3"><legend className="px-2 text-sm font-semibold">{String(row.name ?? `Item ${index + 1}`)}</legend>{listConfig.fields.map((field) => <label key={field.key} className={`block text-sm font-medium ${field.type === 'checkbox' ? 'flex items-center gap-2' : ''}`}>{field.type === 'checkbox' ? <><input type="checkbox" checked={Boolean(row[field.key])} disabled={!canEdit} onChange={(event) => updateList(listConfig.key, (current) => current.map((item) => item.id === row.id ? { ...item, [field.key]: event.target.checked } : section === 'Currencies' && field.key === 'isDefault' && event.target.checked ? { ...item, isDefault: false } : item))} className="h-4 w-4 accent-orange-600"/>{field.label}</> : <>{field.label}{renderField(field, row[field.key], !canEdit || (section === 'Payment Gateways' && field.key === 'apiKey'), (value) => updateList(listConfig.key, (current) => current.map((item) => item.id === row.id ? { ...item, [field.key]: value } : item)))}{field.help && <span className="mt-1 block text-xs font-normal text-muted-foreground">{field.help}</span>}</>}</label>)}<div className="flex items-end"><button type="button" disabled={!canEdit} onClick={() => { if (window.confirm(`Delete ${listConfig.label} â€œ${String(row.name ?? 'item')}â€?`)) updateList(listConfig.key, (current) => current.filter((item) => item.id !== row.id)); }} className="rounded-lg border border-rose-300 px-3 py-2 text-sm text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/30">Delete</button>{section === 'Payment Gateways' && <button type="button" disabled={!canEdit} onClick={() => updateList(listConfig.key, (current) => current.map((item) => item.id === row.id ? { ...item, enabled: !item.enabled, status: item.enabled ? 'Disabled' : 'Enabled (demo only)' } : item))} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50">{row.enabled ? 'Disconnect demo gateway' : 'Connect demo gateway'}</button>}</div></fieldset>)}</div>
      <Actions canEdit={canEdit} onCancel={cancel} onReset={reset} saving={false}/>
    </form>;
  }

  return <form onSubmit={save} className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
    <header className="border-b border-border pb-3"><h2 className="text-lg font-semibold">{section}</h2><p className="mt-1 text-sm text-muted-foreground">{scope === 'personal' ? 'Personal preferences are kept separately for this demo account.' : 'Configuration is illustrative and stored in this browser only; it does not change live services.'}</p></header>
    {section === 'App Settings' && <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">The PeoplePilot product identity is fixed in this prototype. Maintenance mode is a saved demo flag and does not take the application offline.</p>}
    {section === 'Payment Gateways' && <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">No payment gateway is connected. Credential fields are masked placeholders; do not enter real keys. No financial transactions are processed.</p>}
    {section === 'Language' && <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">English is the complete interface language. Other translations are partial and are not offered as complete languages.</p>}
    {error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">{error}</p>}{notice && <p role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">{notice}</p>}
    <div className="grid gap-4 sm:grid-cols-2">{fieldList.map((field) => <label key={field.key} className={`block text-sm font-medium ${field.type === 'checkbox' ? 'flex items-center gap-2 rounded-lg border border-border p-3' : ''}`}>{field.type === 'checkbox' ? <><input type="checkbox" checked={Boolean(draft[field.key])} disabled={!canEdit} onChange={(event) => update(field.key, event.target.checked)} className="h-4 w-4 accent-orange-600"/>{field.label}</> : <>{field.label}{renderField(field, draft[field.key], !canEdit || field.disabled === true, (value) => update(field.key, value))}{field.help && <span className="mt-1 block text-xs font-normal text-muted-foreground">{field.help}</span>}</>}</label>)}</div>
    {fieldList.length === 0 && <p className="rounded-lg border border-dashed border-border p-5 text-sm text-muted-foreground">There are no configurable items in this section.</p>}
    <Actions canEdit={canEdit} onCancel={cancel} onReset={reset} saving={false}/>
  </form>;
}

function renderField(field: Field, value: unknown, disabled: boolean, onChange: (value: string | number) => void) {
  const className = 'mt-1.5 block min-h-10 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60';
  if (field.type === 'select') return <select className={className} disabled={disabled} value={String(value ?? '')} onChange={(event) => onChange(event.target.value)}>{(field.options ?? []).map((option) => <option key={option}>{option}</option>)}</select>;
  if (field.type === 'textarea') return <textarea className={className} disabled={disabled} rows={3} value={String(value ?? '')} onChange={(event) => onChange(event.target.value)}/>;
  return <input className={className} type={field.type ?? 'text'} disabled={disabled} min={field.type === 'number' ? field.min : undefined} max={field.type === 'number' ? field.max : undefined} value={field.type === 'number' ? Number(value ?? 0) : String(value ?? '')} onChange={(event) => onChange(field.type === 'number' ? Number(event.target.value) : event.target.value)}/>;
}

function Actions({ canEdit, onCancel, onReset, saving }: { canEdit: boolean; onCancel: () => void; onReset: () => void; saving: boolean }) {
  return <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4"><button type="button" onClick={onCancel} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">Cancel</button><button type="button" disabled={!canEdit} onClick={onReset} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted disabled:opacity-50">Reset to demo defaults</button><button type="submit" disabled={!canEdit || saving} className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">Save changes</button></div>;
}

