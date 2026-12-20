'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';

const guides: Array<{ route: string; title: string; description: string }> = [
  { route: '/dashboard', title: 'Dashboard', description: 'See a role-aware snapshot of workforce activity, key metrics, and shortcuts to the work that needs attention.' },
  { route: '/employee/dashboard', title: 'Employee Dashboard', description: 'See your personal work summary, upcoming leave and attendance details, and shortcuts to employee tools.' },
  { route: '/employee/profile', title: 'My Profile', description: 'Review your personal details, employment information, and organization profile.' },
  { route: '/profile', title: 'Profile', description: 'Review your personal and employment details, contact information, and profile preferences.' },
  { route: '/attendance/shifts', title: 'Shift Management', description: 'Review shift schedules, assign working hours, and manage shift coverage for your team.' },
  { route: '/attendance', title: 'Attendance', description: 'Track check-in and check-out records, review working hours, and manage attendance information.' },
  { route: '/leave', title: 'Leave Management', description: 'Review leave balances and applications, submit time-off requests, and handle approvals available to your role.' },
  { route: '/payroll', title: 'Payroll', description: 'Review payroll information, salary records, and payslips available for your account.' },
  { route: '/documents', title: 'Documents', description: 'Browse employee documents, review their status, and manage the files you are permitted to access.' },
  { route: '/assets', title: 'Assets', description: 'Keep track of assigned equipment, asset records, and return or maintenance information.' },
  { route: '/helpdesk', title: 'Helpdesk', description: 'Follow employee support requests, check their status, and coordinate resolutions.' },
  { route: '/recruitment', title: 'Recruitment', description: 'Manage job openings, candidate applications, interview schedules, and hiring progress.' },
  { route: '/training', title: 'Training', description: 'Explore learning programs, assign training to eligible employees, and track completion.' },
  { route: '/lifecycle', title: 'Onboarding & Offboarding', description: 'Coordinate onboarding and offboarding checklists, tasks, and employee transitions.' },
  { route: '/engagement', title: 'Engagement & Culture', description: 'Review team activities and participation that support a connected workplace.' },
  { route: '/reports', title: 'Reports', description: 'Explore workforce reports and analytics available under your role and plan.' },
  { route: '/projects', title: 'Projects & Tasks', description: 'Organize projects, track task ownership, and follow work progress across your team.' },
  { route: '/policies', title: 'Policies & Compliance', description: 'Review workplace policies, track employee acknowledgements, and manage compliance documents.' },
  { route: '/employees', title: 'Employees', description: 'Search the employee directory, review profiles, and manage employee records available to your role.' },
  { route: '/performance', title: 'Performance Management', description: 'Review performance goals, evaluations, and progress over the selected review period.' },
  { route: '/vendors', title: 'Vendors', description: 'Manage supplier contacts and review vendor activity and purchase history.' },
  { route: '/subscription', title: 'Subscription', description: "Review the organization's plan, included modules, and available subscription options." },
  { route: '/settings', title: 'Settings', description: 'Configure account and organization preferences that are available to your role.' },
];

export function ModuleGuide({ role }: { role: string }) {
  const pathname = usePathname() ?? '/';
  const guide = [...guides].sort((a, b) => b.route.length - a.route.length).find((item) => pathname === item.route || pathname.startsWith(`${item.route}/`));
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!guide) { setVisible(false); setClosing(false); return; }
    setClosing(false);
    const key = `peoplepilot-module-guide:${role}:${guide.route}`;
    try {
      if (window.localStorage.getItem(key)) { setVisible(false); return; }
      setVisible(true);
      window.localStorage.setItem(key, 'viewed');
    } catch { setVisible(true); }
  }, [guide, role]);
  if (!guide || !visible) return null;
  const dismiss = () => { setClosing(true); window.setTimeout(() => setVisible(false), 220); };
  return <aside role="status" className="${closing ? 'module-guide-exit' : 'module-guide-enter'} fixed left-1/2 top-3 z-[60] w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 rounded-2xl border border-border bg-card p-4 pr-12 shadow-xl sm:top-5 sm:w-[min(33.333vw,42rem)] sm:min-w-[22rem]">
    <button type="button" onClick={dismiss} aria-label="Dismiss module introduction" className="absolute right-3 top-3 rounded-lg p-1.5 text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>
    <p className="text-xs font-semibold uppercase tracking-wide text-primary">Module guide</p><h2 className="mt-1 text-base font-semibold">{guide.title}</h2><p className="mt-1 text-sm leading-5 text-muted-foreground">{guide.description}</p>
  </aside>;
}
