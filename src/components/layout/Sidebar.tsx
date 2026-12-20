'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AuthUser } from '@/lib/auth';
import { DashboardBrandLogo } from '@/components/branding/DashboardBrandLogo';
import { BrandMark } from '@/components/branding/BrandLogo';
import { Avatar } from '@/components/ui/Avatar';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useTheme } from '@/components/providers/ThemeProvider';
import { apiFetch } from '@/lib/http';
import { ClipboardCheck, Clock3, GraduationCap, LifeBuoy, Laptop, Megaphone, Briefcase } from 'lucide-react';
import {
  IconDashboard,
  IconEmployees,
  IconAttendance,
  IconLeave,
  IconPayroll,
  IconRecruitment,
  IconVendors,
  IconReports,
  IconSettings,
  IconLogOut,
} from '@/components/ui/icons';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
  permission?: string;
  module?: string;
}

export const mainNav: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: IconDashboard, module: 'dashboard' },
  { href: '/employees', label: 'Employees', icon: IconEmployees, permission: 'employees.view', module: 'employees' },
  { href: '/attendance', label: 'Attendance', icon: IconAttendance, permission: 'attendance.view', module: 'attendance' },
  { href: '/attendance/shifts', label: 'Shift Management', icon: Clock3, permission: 'attendance.manage', module: 'attendance' },
  { href: '/leave', label: 'Leave', icon: IconLeave, permission: 'leave.view', module: 'leave' },
  { href: '/payroll', label: 'Payroll', icon: IconPayroll, permission: 'payroll.view', module: 'payroll' },
  { href: '/recruitment', label: 'Recruitment', icon: IconRecruitment, permission: 'recruitment.view.dashboard', module: 'recruitment' },
  { href: '/lifecycle', label: 'Onboarding & Offboarding', icon: ClipboardCheck, permission: 'lifecycle.view' },
  { href: '/projects', label: 'Projects & Tasks', icon: Briefcase, permission: 'projects.view', module: 'projects' },
  { href: '/documents', label: 'Documents', icon: IconEmployees, permission: 'documents.view', module: 'documents' },
  { href: '/assets', label: 'Asset Management', icon: Laptop, permission: 'assets.manage', module: 'asset-management' },
  { href: '/vendors', label: 'Vendors', icon: IconVendors, permission: 'vendors.view', module: 'vendors' },
  { href: '/helpdesk', label: 'Employee Helpdesk', icon: LifeBuoy, permission: 'helpdesk.manage', module: 'employee-helpdesk' },
  { href: '/training', label: 'Training & Development', icon: GraduationCap, permission: 'training.manage', module: 'training-development' },
  { href: '/performance', label: 'Performance Management', icon: ClipboardCheck, permission: 'performance.view', module: 'performance' },
  { href: '/engagement', label: 'Engagement & Culture', icon: Megaphone },
  { href: '/policies', label: 'Policies & Compliance', icon: ClipboardCheck, permission: 'policies.manage', module: 'policy-compliance' },
  { href: '/reports', label: 'Reports & Analytics', icon: IconReports, permission: 'reports.view', module: 'reports' },
  { href: '/subscription', label: 'Subscription & Billing', icon: IconSettings, permission: 'subscriptions.view' },
  { href: '/settings', label: 'Settings', icon: IconSettings },
];
export const employeePrimaryNav: NavItem[] = [
  { href: '/employee/dashboard', label: 'Dashboard', icon: IconDashboard, module: 'dashboard' },
  { href: '/attendance', label: 'Attendance', icon: IconAttendance, module: 'attendance' },
  { href: '/leave', label: 'Leave', icon: IconLeave, module: 'leave' },
  { href: '/payroll', label: 'Payslips', icon: IconPayroll, module: 'payroll' },
  { href: '/documents', label: 'Documents', icon: IconEmployees, module: 'documents' },
  { href: '/assets', label: 'Asset Management', icon: Laptop, module: 'asset-management' },
  { href: '/helpdesk', label: 'Helpdesk', icon: LifeBuoy, module: 'employee-helpdesk' },
  { href: '/training', label: 'Training & Development', icon: GraduationCap, module: 'training-development' },
  { href: '/performance', label: 'My Performance', icon: ClipboardCheck, permission: 'performance.self', module: 'performance' },
  { href: '/lifecycle', label: 'Onboarding & Offboarding', icon: ClipboardCheck, module: 'onboarding-offboarding' },
  { href: '/engagement', label: 'Engagement & Culture', icon: Megaphone, module: 'employee-engagement' },
  { href: '/policies', label: 'My Policies', icon: ClipboardCheck, permission: 'policies.employee.view', module: 'policy-compliance' },
  { href: '/reports', label: 'My Reports', icon: IconReports, module: 'reports' },
  { href: '/projects', label: 'Projects', icon: Briefcase, permission: 'projects.view', module: 'projects' },
  { href: '/projects/tasks', label: 'Tasks', icon: ClipboardCheck, permission: 'projects.view', module: 'projects' },
  { href: '/settings', label: 'Settings', icon: IconSettings },
];

function navLabel(label: string, t: (key: string) => string) {
  const key: Record<string, string> = { Dashboard: 'dashboard', Employees: 'employees', Attendance: 'attendance', Leave: 'leave', Payroll: 'payroll', Payslips: 'payroll', Settings: 'settings', 'Organization Settings': 'settings', Reports: 'reports', 'Reports & Analytics': 'reports', Recruitment: 'recruitment', Documents: 'documents', 'Onboarding & Offboarding': 'onboarding', 'Training & Development': 'training', 'Engagement & Culture': 'engagement', 'Shift Management': 'shifts', 'Asset Management': 'assets', 'Employee Helpdesk': 'helpdesk', Vendors: 'vendors', Notifications: 'notifications', 'Global Search': 'search', 'Performance Management': 'performance', 'My Performance': 'performance', 'Subscription & Billing': 'subscription' };
  return key[label] ? t(key[label]!) : label;
}

export function Sidebar({
  open,
  onClose,
  collapsed = false,
  onToggleCollapse,
  user,
  lifecycleEnabled = false,
  engagementEnabled = false,
  onLogout,
}: {
  open: boolean;
  onClose: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  user?: AuthUser | null;
  lifecycleEnabled?: boolean;
  engagementEnabled?: boolean;
  onLogout?: () => void;
}) {
  const pathname = usePathname() || '/';
  const { t } = useLocale();
  const { sidebarSize } = useTheme();
  const [modulePreferences, setModulePreferences] = useState<Record<string, boolean> | null>(null);
  const [orderedHrefs, setOrderedHrefs] = useState<string[] | null>(null);
  const [draggingHref, setDraggingHref] = useState<string | null>(null);
  const preferenceUserId = user?.id;
  const preferenceUserRole = user?.role;
  useEffect(() => {
    if (!preferenceUserId || !['org_admin', 'hr_manager'].includes(preferenceUserRole ?? '')) { setModulePreferences(null); return; }
    let active = true;
    void apiFetch('/settings/organization').then((response) => response.ok ? response.json() : null).then((settings: { modulePreferences?: Record<string, boolean> } | null) => { if (active) setModulePreferences(settings?.modulePreferences ?? null); }).catch(() => { if (active) setModulePreferences(null); });
    return () => { active = false; };
  }, [preferenceUserId, preferenceUserRole]);
  useEffect(() => {
    const update = (event: Event) => setModulePreferences((event as CustomEvent<Record<string, boolean>>).detail);
    window.addEventListener('organization-module-preferences-updated', update);
    return () => window.removeEventListener('organization-module-preferences-updated', update);
  }, []);

  const isActive = (href: string) => {
    if (href === '/documents') return pathname === href;
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const aliases: Record<string, string[]> = { 'onboarding-offboarding': ['onboarding-offboarding', 'employee-lifecycle', 'lifecycle'], 'employee-engagement': ['employee-engagement', 'engagement'] };
  const entitled = (module: string) => user?.planModules != null && (aliases[module] ?? [module]).some((key) => user.planModules?.includes(key));
  const hasNavigationPermission = (item: NavItem) => !item.permission
    || user?.permissions.includes('*')
    || user?.permissions.includes(item.permission)
    || (item.href === '/projects' && user?.permissions.includes('projects.manage'))
    || (item.href === '/policies' && user?.permissions.some((permission) => ['policies.manage', 'policies.view', 'policies.employee.view', 'policies.acknowledge'].includes(permission)))
    || (item.href === '/lifecycle' && user?.permissions.some((permission) => ['lifecycle.view', 'lifecycle.self', 'lifecycle.approve.manager', 'lifecycle.approve.hr', 'lifecycle.offboarding.initiate', 'lifecycle.manage', 'lifecycle.tasks.manage', 'lifecycle.templates.manage'].includes(permission)))
    || (item.href === '/reports' && user?.role === 'platform_admin' && user.permissions.includes('platform.tenants.view'));
  const roleNavigation = user?.role === 'employee'
    ? employeePrimaryNav.filter((item) => hasNavigationPermission(item) && (item.href !== '/lifecycle' || (lifecycleEnabled && user.permissions.includes('lifecycle.self'))) && (item.href !== '/engagement' || engagementEnabled) && (!item.module || entitled(item.module)))
    : mainNav.filter((item) => (item.href !== '/lifecycle' || lifecycleEnabled) && (item.href !== '/engagement' || engagementEnabled) && (item.href !== '/settings' || user?.role === 'org_admin' || user?.role === 'hr_manager') && hasNavigationPermission(item) && (!item.module || item.href === '/policies' || item.href === '/settings' || entitled(item.module)));
  const preferenceAllowed = (item: NavItem) => {
    if (!modulePreferences) return true;
    const routePreference: Record<string, string[]> = { '/employees': ['employees'], '/projects': ['projects'], '/reports': ['reports'], '/recruitment': ['leads', 'pipeline'], '/engagement': ['activities'], '/payroll': ['accounting'] };
    return (routePreference[item.href] ?? []).every((key) => modulePreferences[key] !== false);
  };
  const navigation = roleNavigation.filter(preferenceAllowed);
  const orderKey = `peoplepilot-sidebar-order:${user?.role ?? 'guest'}`;
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(orderKey) ?? 'null') as unknown;
      setOrderedHrefs(Array.isArray(saved) ? saved.filter((href): href is string => typeof href === 'string') : null);
    } catch { setOrderedHrefs(null); }
  }, [orderKey]);
  const visibleNavigation = orderedHrefs ? [...navigation].sort((a, b) => {
    const ai = orderedHrefs.indexOf(a.href), bi = orderedHrefs.indexOf(b.href);
    return (ai < 0 ? Number.MAX_SAFE_INTEGER : ai) - (bi < 0 ? Number.MAX_SAFE_INTEGER : bi);
  }) : navigation;
  const moveNavigation = (source: string, target: string) => {
    if (source === target) return;
    const hrefs = visibleNavigation.map((item) => item.href);
    const from = hrefs.indexOf(source), to = hrefs.indexOf(target);
    if (from < 0 || to < 0) return;
    hrefs.splice(to, 0, hrefs.splice(from, 1)[0]!);
    setOrderedHrefs(hrefs);
    try { window.localStorage.setItem(orderKey, JSON.stringify(hrefs)); } catch { /* The current session remains reordered. */ }
  };

  return (
    <>
      <aside
        style={{ '--sidebar-expanded-width': sidebarSize === 'compact' ? '13rem' : sidebarSize === 'wide' ? '19rem' : '16rem' } as CSSProperties}
        className={`fixed inset-y-0 start-0 z-40 flex h-dvh min-h-0 shrink-0 flex-col overflow-hidden bg-sidebar text-sidebar-foreground shadow-xl transition-all duration-200 md:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'} ${collapsed ? 'w-64 md:w-16' : 'w-64 md:w-[var(--sidebar-expanded-width)]'}`}>
        <div className={`${collapsed ? 'relative flex h-16 items-center justify-center border-b border-white/10 px-1' : 'flex h-16 items-center gap-2 border-b border-white/10 px-3'}`}>
          {collapsed
            ? <BrandMark className="h-6 w-8" priority />
            : <DashboardBrandLogo user={user} className="h-10 w-36 rounded-md" priority />}
          {onToggleCollapse && (
            <button
              type="button"
              className={`${collapsed ? 'absolute end-1 top-0 z-10 flex h-5 w-5 items-center justify-center rounded-md p-1' : 'ml-auto rounded-md p-1.5'} text-slate-400 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-brand-400`}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={onToggleCollapse}
            >
              <svg role="img" aria-hidden="true" focusable="false" className={collapsed ? 'h-3 w-3' : 'h-5 w-5'} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {collapsed ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7" />
                )}
              </svg>
            </button>
          )}
          <button
            type="button"
            className={`${collapsed ? 'absolute end-1 bottom-0 flex h-5 w-5 items-center justify-center rounded-md p-1' : 'rounded-md p-1.5'} text-slate-400 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-brand-400 md:hidden`}
            aria-label="Close navigation"
            onClick={onClose}
          >
            <svg role="img" aria-hidden="true" focusable="false" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className={`sidebar-scroll flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain py-2 ${collapsed ? 'px-3 md:px-2' : 'px-3'}`}>
          <ul className="space-y-1">
            {visibleNavigation.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href} draggable onDragStart={(event) => { setDraggingHref(item.href); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', item.href); }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); moveNavigation(draggingHref ?? event.dataTransfer.getData('text/plain'), item.href); setDraggingHref(null); }} onDragEnd={() => setDraggingHref(null)} className={`cursor-grab active:cursor-grabbing ${draggingHref === item.href ? 'opacity-50' : 'hover:opacity-95'}`}>
                  <Link
                    href={item.href}
                    prefetch={false}
                    title={collapsed ? item.label : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    className={`group relative flex items-center rounded-lg py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand-400 ${collapsed ? 'gap-3 px-3 md:justify-center md:px-0' : 'gap-3 px-3'} ${
                      active
                        ? 'bg-brand-500/15 text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                    aria-current={active ? 'page' : undefined}
                    onClick={onClose}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className={`truncate ${collapsed ? 'md:hidden' : ''}`}>{navLabel(item.label, t)}</span>
                    {active && (
                      <span className={`h-1.5 w-1.5 rounded-full bg-brand-400 ${collapsed ? 'absolute right-1' : 'ml-auto'}`} aria-hidden="true" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-auto border-t border-white/10 pt-4">
            <div className={`flex items-center gap-3 rounded-lg py-2 ${collapsed ? 'px-3 md:justify-center md:px-0' : 'px-3'}`}>
              {(() => {
                const displayName = user
                  ? user.firstName
                    ? `${user.firstName} ${user.lastName}`.trim()
                    : user.email.split('@')[0]
                  : null;
                return (
                  <>
                  <Avatar name={displayName ?? 'User'} src={user?.avatarUrl} userId={user?.id} size="md" className={`${collapsed ? 'md:hidden' : ''}`} />
                  <div className={`min-w-0 flex-1 ${collapsed ? 'md:hidden' : ''}`}>
                        <p className="truncate text-sm font-medium text-white">{displayName ?? 'Not signed in'}</p>
                        <p className="truncate text-xs text-slate-400">{user?.role ?? 'Guest'}</p>
                  </div>
                  </>
                );
              })()}
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogout?.();
              }}
              title={collapsed ? 'Sign out' : undefined}
              aria-label={collapsed ? 'Sign out' : undefined}
              className={`mt-1 flex w-full items-center rounded-lg py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white focus-visible:ring-2 focus-visible:ring-brand-400 ${collapsed ? 'gap-3 px-3 md:justify-center md:px-0' : 'gap-3 px-3'}`}
            >
              <IconLogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className={collapsed ? 'md:hidden' : ''}>Sign out</span>
            </button>
          </div>
        </nav>
      </aside>
      <div aria-hidden="true" className="hidden shrink-0 md:block" style={{ width: collapsed ? '4rem' : sidebarSize === 'compact' ? '13rem' : sidebarSize === 'wide' ? '19rem' : '16rem' }} />

      {open && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          aria-label="Close navigation"
          onClick={onClose}
        />
      )}
    </>
  );
}
