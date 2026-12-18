import { employees, prototypeOrganization } from './prototype-data';

export type OrganizationRef = { id: string; name: string; slug: string };
export type AuthUser = {
  id: string; email: string; firstName: string; lastName: string; avatarUrl?: string | null; locale?: string;
  role: string | null; organization: OrganizationRef | null; permissions: string[]; planModules?: string[] | null;
  subscriptionPlanKey?: string | null; subscriptionStatus?: string | null; subscriptionAccessRestricted?: boolean; mustChangePassword: boolean;
};
export type DemoRoleKey = 'platform_admin' | 'org_admin' | 'hr_manager' | 'employee';
export interface MeResponse { user: { id: string; email: string; firstName: string; lastName: string; avatarUrl?: string | null; locale?: string }; organization: OrganizationRef | null; role: string | null; permissions: string[]; planModules?: string[] | null; subscriptionPlanKey?: string | null; subscriptionStatus?: string | null; subscriptionAccessRestricted?: boolean; mustChangePassword?: boolean; }
export class AuthError extends Error { constructor(message: string, readonly status?: number) { super(message); this.name = 'AuthError'; } }

const roleNames: Record<DemoRoleKey, number> = { platform_admin: 0, org_admin: 1, hr_manager: 1, employee: 0 };
let current: AuthUser | null = null;
function buildUser(role: DemoRoleKey, email?: string): AuthUser {
  const index = roleNames[role];
  const source = employees[index];
  const hrPermissions = ['reports.view','employees.view','employees.create','employees.update','employees.deactivate','attendance.view','attendance.manage','attendance.report','leave.view','leave.request','leave.approve','leave.manage.balances','leave.manage.types','recruitment.view.dashboard','recruitment.view.job-openings','recruitment.manage.job-openings','recruitment.view.candidates','recruitment.manage.candidates','recruitment.view.applications','recruitment.manage.applications','recruitment.view.interviews','recruitment.manage.interviews','recruitment.view.offers','payroll.view','payroll.manage.salary','payroll.manage.periods','payroll.calculate','payroll.review','vendors.view','vendors.manage','documents.self','documents.view','documents.upload','documents.review','documents.requirements.manage','documents.sensitive.view','training.self','training.manage','helpdesk.self','helpdesk.manage','helpdesk.internal','assets.self','assets.manage','lifecycle.view','lifecycle.manage','lifecycle.tasks.manage','lifecycle.templates.manage','lifecycle.offboarding.initiate','lifecycle.approve.manager','lifecycle.approve.hr','lifecycle.self','engagement.view','engagement.manage','performance.view','policies.view','settings.organization.view','settings.hr.manage','ai.chat'];
  const employeePermissions = ['employees.view','attendance.view','attendance.checkin','attendance.checkout','leave.view','leave.request','documents.self','training.self','helpdesk.self','assets.self','lifecycle.self','engagement.view','projects.view','payroll.self','performance.self','ai.chat'];
  const adminPermissions = [...new Set([...hrPermissions, ...employeePermissions, 'projects.view','projects.manage','performance.view','performance.manage','policies.manage','subscriptions.view','subscriptions.billing.manage','settings.organization.view','settings.organization.update','settings.attendance.manage','settings.leave.manage','settings.payroll.manage','settings.hr.manage','settings.roles.manage','roles.manage','branches.manage','departments.manage','designations.manage'])];
  const permissions = role === 'org_admin' ? ['*', ...adminPermissions] : role === 'platform_admin' ? ['platform.tenants.view','platform.tenants.manage','platform.plans.manage'] : role === 'hr_manager' ? hrPermissions : employeePermissions;
  const identity = role === 'employee' ? employees[0] : role === 'hr_manager' ? employees[13] : source;
  return { id: role === 'platform_admin' ? 'demo-platform-admin' : identity.user.id, email: email?.trim() || (role === 'platform_admin' ? 'devika.shah@demo.suryatech.in' : identity.user.email), firstName: role === 'platform_admin' ? 'Devika' : identity.firstName, lastName: role === 'platform_admin' ? 'Shah' : identity.lastName, avatarUrl: role === 'platform_admin' ? null : identity.user.avatarUrl, locale: 'en', role, organization: role === 'platform_admin' ? null : prototypeOrganization, permissions, planModules: ['employees', 'documents', 'attendance', 'leave', 'payroll', 'recruitment', 'projects', 'onboarding-offboarding', 'employee-engagement', 'policy-compliance', 'vendors', 'asset-management', 'employee-helpdesk', 'training-development', 'performance', 'reports', 'settings'], subscriptionPlanKey: 'enterprise', subscriptionStatus: 'ACTIVE', subscriptionAccessRestricted: false, mustChangePassword: false };
}
function store(user: AuthUser | null) { current = user; if (typeof window !== 'undefined') { if (user) localStorage.setItem('hrm-prototype-user', JSON.stringify(user)); else localStorage.removeItem('hrm-prototype-user'); } }
export const login: (email: string, password: string, rememberMe?: boolean) => Promise<AuthUser> = async (email, password) => {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail.includes('@') || !password.trim()) throw new AuthError('Enter a valid demo email and password.', 400);
  const demoAccounts: Record<string, DemoRoleKey> = {
    'ananya.iyer@suryatech.in': 'org_admin',
    'aditi.bansal@suryatech.in': 'hr_manager',
    'aarav.sharma@suryatech.in': 'employee',
    'devika.shah@demo.suryatech.in': 'platform_admin',
  };
  const role = demoAccounts[normalizedEmail];
  if (!role) throw new AuthError('Use the Admin, HR Manager, or Employee demo account shown on this page.', 401);
  const user = buildUser(role);
  store(user);
  return user;
};
export async function demoLogin(role: DemoRoleKey): Promise<AuthUser> { const user = buildUser(role); store(user); return user; }
export async function logout(): Promise<void> { store(null); }
export async function fetchMe(): Promise<AuthUser> {
  if (!current && typeof window !== 'undefined') { try { current = JSON.parse(localStorage.getItem('hrm-prototype-user') ?? 'null') as AuthUser | null; } catch { current = null; } }
  if (!current) throw new AuthError('Sign in to open this workspace.', 401);
  return current;
}
export const requestPasswordReset: (email: string) => Promise<void> = async () => {};
export const resetPassword: (token: string, password: string, confirmPassword: string) => Promise<void> = async () => {};
export const changeFirstLoginPassword: (current: string, password: string, confirm: string) => Promise<void> = async () => {};
