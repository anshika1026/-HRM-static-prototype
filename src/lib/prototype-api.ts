import { attendance, candidates, departments, employees, leaveRequests, mockLists, notifications, projects, prototypeOrganization } from './prototype-data';

type MockRecord = { id?: string; [key: string]: unknown };
const lists: Record<string, MockRecord[]> = Object.fromEntries(Object.entries(mockLists).map(([key, value]) => [key, [...value] as MockRecord[]]));
const storageKey = 'hrm-prototype-demo-data-v1';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const clone = <T,>(value: T): T => structuredClone(value);
function restoreLists() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Record<string, MockRecord[]> | null;
    if (!saved || typeof saved !== 'object') return;
    for (const [key, value] of Object.entries(saved)) if (Array.isArray(value)) lists[key] = value;
  } catch { /* Ignore unavailable or invalid browser storage and use the fixtures. */ }
}
function saveLists() {
  try { localStorage.setItem(storageKey, JSON.stringify(lists)); } catch { /* Keep this session usable if browser storage is full or disabled. */ }
}
function demoEmployeeRecord() {
  try {
    const session = JSON.parse(localStorage.getItem('hrm-prototype-user') ?? 'null') as { role?: string; id?: string } | null;
    return session?.role === 'employee' ? employees.find((employee) => employee.user.id === session.id) ?? employees[0]! : null;
  } catch { return null; }
}
const byResource: Record<string, string> = {
  employee: 'employees', employees: 'employees', 'employee-profiles': 'employee-profiles', departments: 'departments',
  attendance: 'attendance', records: 'attendance-records', leave: 'leaves', leaves: 'leaves', requests: 'leave-requests',
  shifts: 'shifts', 'shift-assignments': 'shift-assignments',
  candidates: 'candidates', applications: 'applications', offers: 'offers', interviews: 'interviews',
  'job-openings': 'job-openings',
  projects: 'projects', tasks: 'tasks', vendors: 'vendors', assets: 'assets', training: 'trainings', trainings: 'trainings',
  performance: 'performance', payroll: 'payroll-records', notifications: 'notifications', announcements: 'announcements',
  organizations: 'organizations', roles: 'roles', plans: 'plans', templates: 'email-templates', 'audit-logs': 'audit-logs',
};
function resourceFor(path: string) {
  const parts = path.split('/').filter(Boolean);
  for (const part of parts) if (byResource[part]) return byResource[part];
  return '';
}
function organizationUser(role = 'org_admin') {
  const employee = role === 'hr_manager' ? employees[13]! : role === 'employee' ? employees[0]! : employees[1]!;
  return { user: { id: employee.user.id, email: employee.user.email, firstName: employee.firstName, lastName: employee.lastName, avatarUrl: employee.user.avatarUrl, locale: 'en' }, organization: prototypeOrganization, role, permissions: ['*', 'attendance.checkin', 'leave.manage.types', 'projects.manage'], planModules: ['employees', 'documents', 'attendance', 'leave', 'payroll', 'recruitment', 'projects', 'onboarding-offboarding', 'employee-engagement', 'policy-compliance'], subscriptionPlanKey: 'enterprise', subscriptionStatus: 'ACTIVE', subscriptionAccessRestricted: false };
}
function demoLeaveBalances(profiles: typeof employees) {
  const definitions = [
    { id: 'lt-1', code: 'EL', name: 'Earned Leave', paid: true, entitlementDays: 18, usedDays: 6 },
    { id: 'lt-2', code: 'CL', name: 'Casual Leave', paid: true, entitlementDays: 12, usedDays: 4 },
    { id: 'lt-3', code: 'SL', name: 'Sick Leave', paid: true, entitlementDays: 10, usedDays: 0 },
  ];
  return profiles.flatMap((employee) => definitions.map((leaveType) => ({
    id: `balance-${employee.id}-${leaveType.id}`,
    organizationId: prototypeOrganization.id,
    employeeProfileId: employee.id,
    leaveTypeId: leaveType.id,
    periodStart: '2026-01-01',
    periodEnd: '2026-12-31',
    entitlementDays: leaveType.entitlementDays,
    accruedDays: leaveType.entitlementDays,
    usedDays: leaveType.usedDays,
    pendingDays: 0,
    adjustmentDays: 0,
    availableDays: leaveType.entitlementDays - leaveType.usedDays,
    leaveType: { id: leaveType.id, name: leaveType.name, code: leaveType.code, paid: leaveType.paid },
    employeeProfile: { id: employee.id, employeeId: employee.employeeId, user: employee.user },
  })));
}
function responseFor(pathname: string, init: RequestInit) {
  const method = (init.method ?? 'GET').toUpperCase();
  const path = pathname.replace(/^\/api\//, '/');
  const body = (() => { try { return JSON.parse(String(init.body ?? '{}')); } catch { return {}; } })();
  const writeMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
  if (writeMethods.includes(method) && path.startsWith('/leave/')) {
    const parts = path.split('/').filter(Boolean);
    const collection = path.includes('/types') ? (lists['leave-types'] ??= []) : (lists['leave-requests'] ??= []);
    const itemId = parts.find((part) => collection.some((item) => item.id === part));
    const index = itemId ? collection.findIndex((item) => item.id === itemId) : -1;
    if (method === 'POST' && index < 0) {
      const employee = demoEmployeeRecord() ?? employees[1]!;
      const created = { id: `leave-demo-${Date.now()}`, employee, employeeProfile: employee, status: 'PENDING', createdAt: new Date().toISOString(), ...body } as MockRecord;
      collection.unshift(created);
      if (!path.includes('/types')) (lists.leaves ??= []).unshift(created);
      return json(created, 201);
    }
    if (method === 'DELETE') { if (index >= 0) collection.splice(index, 1); return json({ success: true, id: itemId }); }
    if (index >= 0) {
      const action = parts.at(-1)?.toLowerCase();
      const status = action === 'approve' ? 'APPROVED' : action === 'reject' ? 'REJECTED' : action === 'cancel' ? 'CANCELLED' : undefined;
      collection[index] = { ...collection[index], ...body, ...(status ? { status } : {}) };
      return json(collection[index]);
    }
    return json({ success: true, ...body });
  }
  if (writeMethods.includes(method) && path.startsWith('/notifications/')) {
    const collection = lists.notifications ?? [];
    if (path.endsWith('/read-all')) { collection.forEach((item) => { item.read = true; item.readAt = new Date().toISOString(); }); return json({ success: true }); }
    const id = path.split('/').filter(Boolean).find((part) => collection.some((item) => item.id === part));
    const item = collection.find((row) => row.id === id);
    if (item) { item.read = true; item.readAt = new Date().toISOString(); }
    return json({ success: true, ...(item ?? {}) });
  }
  if (writeMethods.includes(method) && path.startsWith('/attendance/')) {
    if (path.startsWith('/attendance/shifts')) {
      const collection = lists.shifts ?? (lists.shifts = []);
      const parts = path.split('/').filter(Boolean);
      const itemId = parts.find((part) => collection.some((item) => item.id === part));
      const index = itemId ? collection.findIndex((item) => item.id === itemId) : -1;
      if (method === 'POST') { const created = { id: `shift-${Date.now()}`, isActive: true, ...body } as MockRecord; collection.unshift(created); return json(created, 201); }
      if (index >= 0) { collection[index] = { ...collection[index], ...body }; return json(collection[index]); }
      return json({ success: true, ...body });
    }
    if (path.startsWith('/attendance/shift-assignments')) {
      const collection = lists['shift-assignments'] ?? (lists['shift-assignments'] = []);
      const assignment = body as { employeeId?: string; departmentId?: string; shiftId?: string; effectiveFrom?: string; effectiveTo?: string };
      const employee = employees.find((item) => item.id === assignment.employeeId);
      const department = departments.find((item) => item.id === assignment.departmentId) ?? employee?.department ?? null;
      const shift = (lists.shifts ?? []).find((item) => item.id === assignment.shiftId) ?? lists.shifts?.[0];
      if (!shift) return json({ message: 'Choose an active shift first.' }, 400);
      const created = { id: `shift-assignment-${Date.now()}`, effectiveFrom: assignment.effectiveFrom ?? new Date().toISOString().slice(0, 10), effectiveTo: assignment.effectiveTo ?? null, shift, employeeProfile: employee ?? null, department } as MockRecord;
      collection.unshift(created);
      return json(created, 201);
    }
    const records = lists.attendance as MockRecord[];
    const parts = path.split('/').filter(Boolean);
    if (['check-in', 'check-out', 'admin/punch-in', 'admin/punch-out'].some((action) => path.includes(action))) {
      const employeeId = typeof body.employeeId === 'string' ? body.employeeId : demoEmployeeRecord()?.id ?? employees[0]!.id;
      const employee = employees.find((item) => item.id === employeeId || item.employeeId === employeeId) ?? demoEmployeeRecord() ?? employees[0]!;
      const date = new Date().toISOString().slice(0, 10);
      let record = records.find((item) => (item.employeeProfile as { id?: string } | undefined)?.id === employee.id && item.date === date);
      if (!record) { record = { id: `attendance-${Date.now()}`, date, status: 'PRESENT', employeeProfile: employee }; records.unshift(record); }
      const isOut = path.includes('check-out') || path.includes('punch-out');
      record[isOut ? 'checkOutAt' : 'checkInAt'] = new Date().toISOString();
      record.status = 'PRESENT';
      return json(clone(record));
    }
    const itemId = parts.find((part) => records.some((item) => item.id === part));
    const index = itemId ? records.findIndex((item) => item.id === itemId) : -1;
    if (method === 'PATCH' && index >= 0) { records[index] = { ...records[index], ...body }; return json(clone(records[index])); }
    if (method === 'DELETE') { if (index >= 0) records.splice(index, 1); return json({ success: true }); }
    if (method === 'POST') return json({ success: true, updated: records.length }, 201);
  }
  if (writeMethods.includes(method) && path.startsWith('/recruitment/')) {
    const key = path.includes('/job-openings') ? 'job-openings' : path.includes('/candidates') ? 'candidates' : path.includes('/applications') ? 'applications' : path.includes('/interviews') ? 'interviews' : path.includes('/offers') ? 'offers' : '';
    if (key) {
      const collection = (lists[key] ??= []);
      const parts = path.split('/').filter(Boolean);
      const itemId = parts.find((part) => collection.some((item) => item.id === part));
      const index = itemId ? collection.findIndex((item) => item.id === itemId) : -1;
      if (method === 'POST') { const created = { id: `${key}-${Date.now()}`, status: 'ACTIVE', createdAt: new Date().toISOString(), ...body } as MockRecord; collection.unshift(created); return json(created, 201); }
      if (method === 'DELETE') { if (index >= 0) collection.splice(index, 1); return json({ success: true }); }
      if (index >= 0) { collection[index] = { ...collection[index], ...body }; return json(collection[index]); }
      return json({ success: true, ...body });
    }
  }
  if (writeMethods.includes(method) && path.startsWith('/projects/')) {
    const key = path.includes('/tasks') ? 'tasks' : 'projects';
    const collection = (lists[key] ??= []);
    const parts = path.split('/').filter(Boolean);
    const itemId = parts.find((part) => collection.some((item) => item.id === part));
    const index = itemId ? collection.findIndex((item) => item.id === itemId) : -1;
    if (method === 'POST') { const created = { id: `${key}-${Date.now()}`, status: 'PLANNING', createdAt: new Date().toISOString(), ...body } as MockRecord; collection.unshift(created); return json(created, 201); }
    if (method === 'DELETE') { if (index >= 0) collection.splice(index, 1); return json({ success: true }); }
    if (index >= 0) { collection[index] = { ...collection[index], ...body }; return json(collection[index]); }
    return json({ success: true, ...body });
  }
  if (path === '/auth/me' || path === '/auth/me/') {
    try {
      const session = JSON.parse(localStorage.getItem('hrm-prototype-user') ?? 'null') as { role?: string; id?: string; email?: string; firstName?: string; lastName?: string; avatarUrl?: string | null; permissions?: string[]; planModules?: string[] } | null;
      if (session) {
        const own = employees.find((employee) => employee.user.id === session.id) ?? employees[0]!;
        return json({ user: { id: session.id, email: session.email, firstName: session.firstName, lastName: session.lastName, avatarUrl: session.avatarUrl ?? own.user.avatarUrl }, role: session.role, permissions: session.permissions ?? [], planModules: session.planModules ?? [], organization: session.role === 'platform_admin' ? null : prototypeOrganization, subscriptionPlanKey: 'enterprise', subscriptionStatus: 'ACTIVE', subscriptionAccessRestricted: false, profile: own });
      }
    } catch { /* fall through to the signed-out demo response */ }
  }
  if (path === '/employees/me' || path === '/employees/me/') {
    const session = JSON.parse(localStorage.getItem('hrm-prototype-user') ?? 'null') as { id?: string; avatarUrl?: string | null } | null; const self = employees.find((employee) => employee.user.id === session?.id) ?? employees[1]!;
    return json({ ...self, dateOfBirth: '1996-04-18', gender: 'MALE', nationality: 'Indian', organization: prototypeOrganization, workShift: { id: 'shift-day', name: 'Standard Day Shift' }, profileDetails: { personalEmail: `${self.user.firstName.toLowerCase()}.${self.user.lastName.toLowerCase()}@mail.example.in`, alternatePhone: null, maritalStatus: 'Not specified', bloodGroup: 'O+', currentAddress: 'Indiranagar, Bengaluru', permanentAddress: 'Mysuru, Karnataka', city: self.branch.name, state: 'Karnataka', country: 'India', postalCode: '560038', emergencyContactName: 'Demo family contact', emergencyContactRelationship: 'Parent', emergencyContactPhone: '+91 98765 43210', emergencyContactEmail: 'family@example.in', probationEndDate: '2027-04-18', confirmationDate: null, workLocation: self.branch.name, businessUnit: self.department.name, team: self.department.name, costCenter: `CC-${self.department.id}`, employeeCategory: 'Permanent', noticePeriodDays: 60, contractStartDate: self.hireDate, contractEndDate: null, exitDate: null, exitReason: null }, manager: self.manager ? { employeeId: employees[1]!.employeeId, user: employees[1]!.user } : { employeeId: employees[1]!.employeeId, user: employees[1]!.user }, user: { ...self.user, avatarUrl: session?.avatarUrl ?? self.user.avatarUrl, phone: self.phone } });
  }
  if (path.startsWith('/holidays')) return json([
    { id: 'holiday-1', name: 'Christmas Day', date: '2026-12-25', branchId: null, departmentId: null, type: 'PUBLIC', paid: true },
    { id: 'holiday-2', name: 'Republic Day', date: '2027-01-26', branchId: null, departmentId: null, type: 'PUBLIC', paid: true },
    { id: 'holiday-3', name: 'Holi', date: '2027-03-22', branchId: null, departmentId: null, type: 'PUBLIC', paid: true },
  ]);
  if (path === '/attendance/me' || path === '/attendance/me/') {
    const self = demoEmployeeRecord() ?? employees[0]!;
    const record = attendance.find((item) => item.employeeProfile.id === self.id) ?? null;
    return json({ status: record?.checkOutAt ? 'PUNCHED_OUT' : record?.checkInAt ? 'ON_DUTY' : 'NOT_PUNCHED_IN', date: new Date().toISOString().slice(0, 10), calculatedAt: new Date().toISOString(), elapsedSeconds: 0, productiveSeconds: 0, record: record ? { checkInAt: record.checkInAt, checkOutAt: record.checkOutAt, status: record.status, actualWorkMinutes: null } : null, shift: { name: 'Standard Day', startTime: '09:00', endTime: '18:00' }, breakPolicy: { permittedShortBreaks: 2, maxShortBreakMinutes: 15, totalShortBreakMinutes: 0, remainingTodayMinutes: 30 }, activeBreak: null, nextBreakMinutes: record?.checkInAt ? 90 : 0, completedBreaks: 0, lunch: { startTime: '13:00', endTime: '14:00', durationMinutes: 60, flexible: true } });
  }
  if (path === '/training/me' || path === '/training/me/') return json([
    { enrollmentId: 'enrollment-1', status: 'IN_PROGRESS', assignedAt: '2026-11-20', completedAt: null, title: 'Workplace Security Essentials', provider: 'Suryatech Learning', startsAt: '2026-11-20', endsAt: '2026-12-30' },
  ]);
  if (path === '/documents/me' || path === '/documents/me/') {
    const employee = demoEmployeeRecord() ?? employees[0]!;
    const documentRows = [
      { documentTypeId: 'document-contract', name: 'Employment Contract', category: 'EMPLOYMENT', isRequired: true, status: 'APPROVED', canUpload: false },
      { documentTypeId: 'document-pan', name: 'PAN Card', category: 'IDENTITY', isRequired: true, status: 'APPROVED', canUpload: false },
      { documentTypeId: 'document-address', name: 'Address Proof', category: 'ADDRESS', isRequired: true, status: 'UNDER_REVIEW', canUpload: false },
      { documentTypeId: 'document-bank', name: 'Bank Details', category: 'PAYROLL', isRequired: true, status: 'NOT_UPLOADED', canUpload: true },
    ].map((item) => ({
      id: null,
      versionId: null,
      ...item,
      isSensitive: item.category === 'IDENTITY' || item.category === 'PAYROLL',
      employeeCanUpload: item.canUpload,
      requiresExpiry: false,
      currentVersion: null,
      filename: null,
      mimeType: null,
      fileSize: null,
      uploadedAt: null,
      expiryDate: null,
      reviewerRemarks: null,
      uploader: null,
    }));
    return json({
      employee: { id: employee.id, employeeId: employee.employeeId, firstName: employee.firstName, lastName: employee.lastName, email: employee.email, department: employee.department.name, designation: employee.designation.name },
      planKey: 'enterprise',
      completion: { hasRequirements: true, overallPercent: 75, documentCompletionPercent: 75, totalRequired: 4, completedRequired: 3, missingMandatoryCount: 1, pendingVerificationCount: 1, rejectedCount: 0, submittedCount: 1, approvedCount: 2, requiredCount: 4 },
      uploadMaxFileSizeBytes: 5 * 1024 * 1024,
      usage: { documentCount: 2, employeeStorageBytes: 0, organizationStorageBytes: 0, maxDocumentsPerEmployee: 20, maxStorageMb: 50000 },
      documents: documentRows,
    });
  }
  if (path === '/api/v1/products' || path === '/api/v1/products/') return json([{ id: 'product-hrm', slug: 'people-pilot-hrm', name: 'People Pilot HRM', description: 'A connected people operations workspace for growing teams.', plans: [{ id: 'plan-enterprise', key: 'enterprise', name: 'Enterprise', description: 'Complete HR operations for growing organizations.', entitlements: { maxEmployees: 500, maxStorageMb: 50000, modules: ['Attendance', 'Leave', 'Payroll', 'Recruitment', 'Projects'] }, prices: [{ id: 'price-monthly', billingInterval: 'MONTHLY', amountMinor: 249900, currency: 'INR' }, { id: 'price-yearly', billingInterval: 'YEARLY', amountMinor: 2499000, currency: 'INR' }] }] }]);
  if (path.includes('/api/v1/checkout/orders') && method === 'POST' && !path.includes('payment-session')) return json({ orderId: 'order-demo-2026', accessToken: 'demo-access-token' }, 201);
  if (path.includes('/payment-session')) return json({ provider: 'demo', checkoutUrl: '/checkout/result?demo=success' });
  if (path === '/public/jobs' || path.startsWith('/public/jobs?')) return json({ items: [{ slug: 'senior-software-engineer', title: 'Senior Software Engineer', description: 'Build reliable products for teams across India.', location: 'Bengaluru, Karnataka', employmentType: 'FULL_TIME', department: { name: 'Engineering' }, organization: { slug: 'suryatech', name: prototypeOrganization.name } }, { slug: 'people-operations-associate', title: 'People Operations Associate', description: 'Help create a thoughtful employee experience.', location: 'Mumbai, Maharashtra', employmentType: 'FULL_TIME', department: { name: 'Human Resources' }, organization: { slug: 'suryatech', name: prototypeOrganization.name } }] });
  if (path.startsWith('/public/jobs/')) {
    const slug = path.split('/').filter(Boolean)[2] ?? 'senior-software-engineer';
    const title = slug.split('-').map((word) => word[0]?.toUpperCase() + word.slice(1)).join(' ');
    if (path.endsWith('/applications') && method === 'POST') return json({ referenceNumber: `STI-APP-${new Date().getFullYear()}-0042`, status: 'RECEIVED' }, 201);
    if (path.endsWith('/events')) return json({ success: true });
    return json({ id: `job-${slug}`, slug, title, description: `Join Suryatech Industries and help build the next chapter of our ${title.toLowerCase()} team.`, responsibilities: 'Collaborate with colleagues across India and deliver thoughtful, high-quality work.', requirements: 'Relevant experience, clear communication, and curiosity.', skills: ['Communication', 'Problem solving'], employmentType: 'FULL_TIME', salaryVisible: true, salaryMinimum: 1200000, salaryMaximum: 2200000, salaryCurrency: 'INR', location: 'Bengaluru, Karnataka', publishedAt: '2026-12-01', department: { name: slug.includes('people') ? 'Human Resources' : 'Engineering' }, organization: { slug: 'suryatech', name: prototypeOrganization.name } });
  }
  // API contracts used by the interactive module screens. Keep list endpoints
  // as arrays (or paginated objects where the page expects `data`/`items`).
  if (path.startsWith('/lifecycle/')) {
    const templates = [
      { id: 'lifecycle-onboarding', name: 'New employee onboarding', type: 'ONBOARDING', description: 'Standard joining workflow', isActive: true, definition: { stages: [{ key: 'FIRST_DAY', title: 'First day', sortOrder: 1, tasks: [{ title: 'Complete employee profile', kind: 'FORM', priority: 'MEDIUM', required: true, dueDays: 1 }] }] } },
      { id: 'lifecycle-offboarding', name: 'Employee offboarding', type: 'OFFBOARDING', description: 'Standard exit workflow', isActive: true, definition: { stages: [{ key: 'EXIT_CHECKLIST', title: 'Exit checklist', sortOrder: 1, tasks: [{ title: 'Return company assets', kind: 'CHECKLIST', priority: 'HIGH', required: true, dueDays: 0 }] }] } },
    ];
    if (path.startsWith('/lifecycle/templates')) return json(clone(templates));
    if (path.startsWith('/lifecycle/employees/options')) return json(employees.map((employee) => ({ id: employee.id, employeeId: employee.employeeId, hireDate: employee.hireDate, department: employee.department, designation: employee.designation, user: employee.user })));
    if (path.startsWith('/lifecycle/dashboard')) return json({ total: 2, pendingApproval: 1, inProgress: 1, completed: 0, overdueTasks: 0, recentCases: [] });
    if (path.startsWith('/lifecycle/cases') || path === '/lifecycle/me') return json(path === '/lifecycle/me' ? [] : { items: [], data: [], total: 0, meta: { page: 1, pageSize: 50, total: 0, totalPages: 1 } });
    return json({ success: true, items: [] });
  }
  if (path === '/recruitment/dashboard') return json({ jobs: { total: (lists['job-openings'] ?? []).length, active: (lists['job-openings'] ?? []).filter((job) => ['ACTIVE', 'OPEN', 'PUBLISHED'].includes(String(job.status))).length }, candidates: { total: (lists.candidates ?? []).length }, applications: { total: (lists.applications ?? []).length, pending: (lists.applications ?? []).filter((app) => !['HIRED', 'REJECTED'].includes(String(app.status ?? app.stage))).length }, interviews: { total: (lists.interviews ?? []).length, upcoming: 2 }, offers: { pending: (lists.offers ?? []).length } });
  if (path.startsWith('/documents/employees')) {
    const employeeId = path.split('/').filter(Boolean)[2];
    if (employeeId) {
      const employee = employees.find((item) => item.id === employeeId) ?? employees[0]!;
      return json({ employee: { id: employee.id, employeeId: employee.employeeId, firstName: employee.firstName, lastName: employee.lastName, email: employee.email, department: employee.department.name, designation: employee.designation.name }, completion: { hasRequirements: true, overallPercent: 75, missingMandatoryCount: 1, pendingVerificationCount: 1, rejectedCount: 0, totalRequired: 4, completedRequired: 3 }, documents: [] });
    }
    const items = employees.map((employee, index) => ({ employee: { id: employee.id, employeeId: employee.employeeId, firstName: employee.firstName, lastName: employee.lastName, email: employee.email, department: employee.department.name, designation: employee.designation.name }, completion: { hasRequirements: true, overallPercent: index % 4 === 0 ? 75 : 100, missingMandatoryCount: index % 4 === 0 ? 1 : 0, pendingVerificationCount: index % 5 === 0 ? 1 : 0, rejectedCount: 0 } }));
    return json({ items, page: 1, limit: 20, total: items.length, pages: 1 });
  }
  if (path.startsWith('/helpdesk/')) {
    const departmentsList = departments;
    const tickets = (lists['helpdesk-tickets'] ??= [{ id: 'ticket-demo-1', category: 'HR', subject: 'Update emergency contact', description: 'Please help me update my emergency contact details.', priority: 'NORMAL', status: 'OPEN', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), employeeProfileId: employees[0]!.id, employeeId: employees[0]!.employeeId, firstName: employees[0]!.firstName, lastName: employees[0]!.lastName, departmentId: departments[1]!.id, departmentName: departments[1]!.name, comments: [], attachments: [] }]);
    if (path.endsWith('/departments')) return json(clone(departmentsList));
    if (path === '/helpdesk/me') return json(clone(tickets.filter((ticket) => ticket.employeeProfileId === (demoEmployeeRecord()?.id ?? employees[0]!.id))));
    if (path === '/helpdesk/management') return json(clone(tickets));
    const ticketId = path.split('/').filter(Boolean)[1];
    const ticket = tickets.find((item) => item.id === ticketId);
    if (ticket) return json(clone(ticket));
    return json({ message: 'Ticket not found.' }, 404);
  }
  if (path.startsWith('/training/')) {
    const programs = (lists.trainings ??= [{ id: 'training-1', title: 'Workplace Security Essentials', description: 'Learn practical security habits for the workplace.', category: 'Compliance', provider: 'Suryatech Learning', instructor: 'People Operations', isPublished: true, assignedCount: 8, completedCount: 5, learningObjectives: ['Protect account credentials', 'Report suspicious messages'] }]);
    if (path === '/training/me') return json([{ enrollmentId: 'enrollment-1', programId: 'training-1', status: 'IN_PROGRESS', assignedAt: '2026-11-20', completedAt: null, title: 'Workplace Security Essentials', description: 'Learn practical security habits for the workplace.', learningObjectives: ['Protect account credentials', 'Report suspicious messages'], provider: 'Suryatech Learning', startsAt: '2026-11-20', endsAt: '2026-12-30', category: 'Compliance' }]);
    if (path === '/training/catalog') return json(programs.filter((program) => program.isPublished));
    if (path === '/training/management') return json(clone(programs));
    if (path === '/training/management/enrollments') return json([{ id: 'training-enrollment-1', status: 'COMPLETION_PENDING', title: 'Workplace Security Essentials', employeeProfileId: employees[0]!.id, employeeId: employees[0]!.employeeId, firstName: employees[0]!.firstName, lastName: employees[0]!.lastName, email: employees[0]!.email }]);
    if (path === '/training/management/options') return json({ departments, employees: employees.map(({ id, employeeId, firstName, lastName }) => ({ id, employeeId, firstName, lastName })) });
    return json({ success: true, newEnrollments: 1 });
  }
  if (path.startsWith('/vendors')) {
    const rows: MockRecord[] = (lists.vendors ?? []).map((vendor, index) => ({ ...vendor, vendorName: vendor.vendorName ?? vendor.name, contactPerson: vendor.contactPerson ?? vendor.contactName, email: vendor.email ?? `vendor${index + 1}@example.in`, phone: vendor.phone ?? '+91 98765 43210', address: vendor.address ?? vendor.city ?? 'Bengaluru, India', description: vendor.description ?? 'Demo vendor record', rating: vendor.rating ?? 4, notes: vendor.notes ?? '', createdAt: vendor.createdAt ?? `2026-11-${String((index % 25) + 1).padStart(2, '0')}T09:00:00.000Z`, purchaseCount: 1 + (index % 3), totalSpend: String(vendor.annualSpend ?? 180000), firstPurchaseDate: '2026-10-01', lastPurchaseDate: '2026-12-01', purchases: vendor.purchases ?? [] }));
    if (path === '/vendors/stats' || path.startsWith('/vendors/stats?')) {
      const categories = [...new Set(rows.map((vendor) => String(vendor.category)))].map((category) => ({ category, count: rows.filter((vendor) => vendor.category === category).length }));
      return json({ total: rows.length, active: rows.filter((vendor) => vendor.status === 'ACTIVE').length, inactive: rows.filter((vendor) => vendor.status === 'INACTIVE').length, pending: rows.filter((vendor) => vendor.status === 'PENDING' || vendor.status === 'REVIEW').length, onHold: rows.filter((vendor) => vendor.status === 'ON_HOLD').length, categories });
    }
    const vendorId = path.split('/').filter(Boolean)[1];
    if (vendorId) return json(clone(rows.find((vendor) => vendor.id === vendorId) ?? rows[0]));
    return json({ items: clone(rows), total: rows.length, page: 1, limit: 5, pages: Math.max(1, Math.ceil(rows.length / 5)) });
  }
  if (path === '/attendance/admin/roster' || path.startsWith('/attendance/admin/roster?')) {
    const date = new URL(path, 'https://prototype.invalid').searchParams.get('date') ?? new Date().toISOString().slice(0, 10);
    const rows = employees.map((employee) => ({ id: employee.id, employeeId: employee.employeeId, departmentId: employee.department.id ?? null, user: employee.user, department: employee.department, attendance: (lists.attendance ?? []).find((record) => (record.employeeProfile as { id?: string } | undefined)?.id === employee.id && record.date === date) ?? null }));
    return json({ date, organizationDate: new Date().toISOString().slice(0, 10), timeZone: 'Asia/Kolkata', data: rows, page: 1, pageSize: rows.length, total: rows.length, totalPages: 1 });
  }
  if (path.startsWith('/leave/')) {
    const self = demoEmployeeRecord();
    if (path.startsWith('/leave/types')) { const rows = clone(lists['leave-types'] ?? []); return json({ data: rows, meta: { page: 1, pageSize: 100, total: rows.length, totalPages: 1 } }); }
    if (path.startsWith('/leave/balances')) {
      const visible = self ? [self] : employees;
      const rows = visible.flatMap((employee) => (lists['leave-types'] ?? []).map((leaveType, index) => ({ id: `balance-${employee.id}-${leaveType.id}`, organizationId: prototypeOrganization.id, employeeProfileId: employee.id, leaveTypeId: leaveType.id, periodStart: '2026-01-01', periodEnd: '2026-12-31', entitlementDays: Number(leaveType.annualAllowance ?? 12), accruedDays: Number(leaveType.annualAllowance ?? 12), usedDays: index + 2, pendingDays: index === 0 ? 1 : 0, adjustmentDays: 0, availableDays: Math.max(0, Number(leaveType.annualAllowance ?? 12) - index - 2), leaveType: { id: leaveType.id, name: leaveType.name, code: String(leaveType.name).slice(0, 3).toUpperCase(), paid: true }, employeeProfile: { id: employee.id, employeeId: employee.employeeId, user: employee.user } })));
      return json({ data: rows, meta: { page: 1, pageSize: 100, total: rows.length, totalPages: 1 } });
    }
    if (path.startsWith('/leave/department-policies')) return json(departments.flatMap((department) => (lists['leave-types'] ?? []).map((leaveType) => ({ id: `policy-${department.id}-${leaveType.id}`, departmentId: department.id, leaveTypeId: leaveType.id, year: new Date().getFullYear(), entitlementDays: Number(leaveType.annualAllowance ?? 12), department, leaveType: { id: leaveType.id, name: leaveType.name, code: String(leaveType.name).slice(0, 3).toUpperCase() } }))));
    if (path.startsWith('/leave/approvals/pending')) return json([]);
    if (path.startsWith('/leave/applications')) { const rows = (lists['leave-requests'] ?? []).map((item) => { const employeeProfile = item.employeeProfile as { id: string; employeeId?: string; user?: { firstName: string; lastName: string; email: string } }; const leaveType = item.leaveType as { id?: string; name?: string } | undefined; return { organizationId: prototypeOrganization.id, employeeProfileId: employeeProfile.id, leaveTypeId: leaveType?.id ?? 'lt-1', halfDayPeriod: 'NONE', daysRequested: item.days, submittedAt: item.createdAt ?? new Date().toISOString(), leaveType: { id: leaveType?.id ?? 'lt-1', code: 'CL', name: leaveType?.name ?? String(item.type ?? 'Leave'), paid: true }, ...item }; }); return json({ data: rows, meta: { page: 1, pageSize: 20, total: rows.length, totalPages: 1 } }); }
  }
  if (path.startsWith('/payroll/')) {
    const period = { id: 'period-2026-12', startDate: '2026-12-01', endDate: '2026-12-31', status: 'DRAFT', _count: { records: (lists['payroll-records'] ?? []).length } };
    const components = [{ id: 'component-basic', code: 'BASIC', name: 'Basic pay', type: 'EARNING', calculation: 'FIXED' }, { id: 'component-hra', code: 'HRA', name: 'House rent allowance', type: 'EARNING', calculation: 'PERCENTAGE' }, { id: 'component-pf', code: 'PF', name: 'Provident fund', type: 'DEDUCTION', calculation: 'PERCENTAGE' }];
    const structure = { id: 'salary-structure-standard', name: 'Standard monthly salary', currency: 'INR', monthlyBaseSalary: '100000', components: components.map((salaryComponent) => ({ salaryComponent, amount: '0' })) };
    const assignments = employees.slice(0, 12).map((employee) => ({ id: `salary-assignment-${employee.id}`, effectiveFrom: '2026-01-01', effectiveTo: null, employeeProfile: { id: employee.id, employeeId: employee.employeeId, user: employee.user }, salaryStructure: { name: structure.name, currency: structure.currency, monthlyBaseSalary: String(employee.salary) } }));
    if (path === '/payroll/periods') return json([period]);
    if (path.startsWith('/payroll/periods/') && path.endsWith('/summary')) return json({ period, employeeCount: (lists['payroll-records'] ?? []).length, totals: [{ currency: 'INR', grossEarnings: '1450000', deductions: '261000', netPay: '1189000', unpaidDays: '0' }] });
    if (path.startsWith('/payroll/periods/') && path.endsWith('/records')) return json(clone(lists['payroll-records'] ?? []));
    if (path === '/payroll/salary-structures') return json([structure]);
    if (path === '/payroll/salary-components') return json(components);
    if (path.startsWith('/payroll/salary-assignments')) return json(assignments);
    if (path === '/payroll/my/records') {
      const employee = demoEmployeeRecord();
      const records = (lists['payroll-records'] ?? []).filter((record) => !employee || (record.employeeProfile as { id?: string } | undefined)?.id === employee.id);
      return json(records.map((record) => {
        const grossEarnings = Number(record.grossPay ?? employee?.salary ?? 0);
        const netPay = Number(record.netPay ?? grossEarnings);
        return {
          ...clone(record),
          currency: 'INR',
          grossEarnings: String(grossEarnings),
          totalDeductions: String(Math.max(0, grossEarnings - netPay)),
          netPay: String(netPay),
          unpaidDays: '0',
          payrollPeriod: { startDate: '2026-12-01', endDate: '2026-12-31', status: 'FINALIZED' },
        };
      }));
    }
    if (path === '/payroll/dashboard') return json({ activeSalaryAssignments: assignments.length, totalActiveEmployees: employees.length, periods: { DRAFT: 1 }, latestPeriod: period });
  }
  const resourceKey = resourceFor(path);
  if (path.includes('/email-management/templates/preview') && method === 'POST') return json({ subject: String(body.subject ?? 'Welcome'), text: String(body.body ?? 'Preview message') });
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && resourceKey) {
    const values = lists[resourceKey] ?? (lists[resourceKey] = []);
    const lastId = path.split('/').filter(Boolean).at(-1) ?? '';
    const index = values.findIndex((item) => item.id === lastId);
    if (method === 'POST') { const created = { id: `${resourceKey}-${Date.now()}`, status: 'ACTIVE', ...body } as MockRecord; values.unshift(created); return json(created, 201); }
    if (method === 'DELETE') { if (index >= 0) values.splice(index, 1); return json({ success: true }); }
    if (index >= 0) { values[index] = { ...values[index], ...body, ...(lastId !== resourceKey ? { status: lastId.toUpperCase() } : {}) }; return json(values[index]); }
    return json({ success: true, status: 'UPDATED', message: 'Saved in this prototype session.' });
  }
  if (path.startsWith('/auth/')) {
    if (path.includes('demo-login')) {
      const roles: Record<string, string> = { platform_admin: 'platform_admin', org_admin: 'org_admin', hr_manager: 'hr_manager', employee: 'employee' };
      return json(organizationUser(roles[String(body.role)] ?? 'org_admin'));
    }
    return json(organizationUser());
  }
  if (path === '/organizations/current' || path === '/organization') return json(prototypeOrganization);
  if (path.startsWith('/settings/organization')) return json({ name: prototypeOrganization.name, slug: prototypeOrganization.slug, email: 'people@suryatech.in', timezone: 'Asia/Kolkata', currency: 'INR', dateFormat: 'DD/MM/YYYY', weekStartsOn: 'MONDAY', theme: 'light', settings: {}, departments });
  if (path.includes('/departments')) return json(departments);
  if (path.includes('/employees/stats') || path.endsWith('/stats')) return json({ total: employees.length, active: employees.length, onLeave: 2, newJoiners: 3, totalEmployees: employees.length });
  if (path.startsWith('/reports/personal')) {
    const self = demoEmployeeRecord() ?? employees[0]!;
    const ownAttendance = attendance.filter((record) => record.employeeProfile.id === self.id);
    const ownLeaves = leaveRequests.filter((request) => request.employeeProfile.id === self.id);
    const ownPayroll = (lists['payroll-records'] ?? []).filter((record) => (record as { employeeProfile?: { id?: string } }).employeeProfile?.id === self.id);
    return json({ attendance: { total: ownAttendance.length, present: ownAttendance.filter((record) => record.status === 'PRESENT').length, absent: 0, late: ownAttendance.filter((record) => record.status === 'LATE').length, percent: 100, history: ownAttendance.map((record) => ({ ...record, actualWorkMinutes: null })) }, leave: { byStatus: [], requests: ownLeaves, balances: [{ type: 'Earned Leave', availableDays: 12, usedDays: 6 }, { type: 'Casual Leave', availableDays: 8, usedDays: 4 }, { type: 'Sick Leave', availableDays: 10, usedDays: 0 }] }, payroll: ownPayroll.map((record) => ({ currency: 'INR', grossEarnings: (record as { grossPay?: number }).grossPay ?? 0, netPay: (record as { netPay?: number }).netPay ?? 0, period: { startDate: '2026-12-01', endDate: '2026-12-31' } })) });
  }
  if (path.startsWith('/reports/workforce')) { const self = demoEmployeeRecord(); const rows = self ? [self] : employees; return json({ total: rows.length, active: rows.length, inactive: 0, joiners: self ? 0 : 3, recentJoiners: rows.slice(0, 4).map((employee) => ({ employeeId: employee.employeeId, hireDate: employee.hireDate, user: employee.user, department: employee.department, designation: employee.designation })), byStatus: [{ status: 'ACTIVE', count: rows.length }], byDepartment: self ? [{ departmentId: self.department.id, name: self.department.name, count: 1 }] : departments.map((department, i) => ({ departmentId: department.id, name: department.name, count: i < 4 ? 2 : 1 })), byEmploymentType: [{ type: 'FULL_TIME', count: rows.length }], joinersByMonth: [{ month: 'Dec 2026', count: self ? 0 : 3 }] }); }
  if (path.startsWith('/reports/leave')) { const self = demoEmployeeRecord(); const requests = self ? leaveRequests.filter((request) => request.employeeProfile.id === self.id) : leaveRequests; return json({ total: requests.length, onLeaveToday: self ? 0 : 1, byStatus: [{ status: 'PENDING', count: requests.filter((request) => request.status === 'PENDING').length }, { status: 'APPROVED', count: requests.filter((request) => request.status === 'APPROVED').length }], byType: [{ type: 'Casual Leave', count: 1 }, { type: 'Earned Leave', count: 1 }, { type: 'Sick Leave', count: 1 }], recentApplications: requests.map((request) => ({ status: request.status, startDate: request.startDate, endDate: request.endDate, daysRequested: request.days, createdAt: new Date().toISOString(), leaveType: request.leaveType, employeeProfile: request.employeeProfile })) }); }
  if (path.startsWith('/reports/recruitment')) return json({ openJobs: 2, openPositions: 3, applicants: candidates.length, interviews: 2 });
  if (path.startsWith('/reports/documents')) return json({ completion: { pending: 4, missing: 2, rejected: 1 } });
  if (path.startsWith('/reports/payroll')) return json({ totals: { processedRecords: employees.length }, byStatus: [{ status: 'READY', count: employees.length }] });
  if (path.startsWith('/reports/vendors')) return json({ purchases: { count: 6, totalAmount: 485000 }, note: 'Sample vendor totals' });
  if (path.startsWith('/projects/stats/summary')) return json({ projects: projects.length, active: projects.length, completed: 0, tasks: 24 });
  if (path === '/attendance/shifts' || path.startsWith('/attendance/shifts?')) return json(clone(lists.shifts ?? []));
  if (path === '/attendance/shift-assignments' || path.startsWith('/attendance/shift-assignments?')) return json(clone(lists['shift-assignments'] ?? []));
  if (path.startsWith('/engagement/birthdays')) return json([{ id: 'birthday-1', employeeName: 'Aarav Sharma', department: 'Engineering', date: '2026-12-22', daysUntil: 5 }, { id: 'birthday-2', employeeName: 'Meera Kapoor', department: 'Marketing', date: '2026-12-29', daysUntil: 12 }]);
  if (path.includes('/attendance') && path.includes('summary')) { const self = demoEmployeeRecord(); const records = self ? attendance.filter((record) => record.employeeProfile.id === self.id) : attendance; return json({ date: new Date().toISOString().slice(0, 10), totalEmployees: self ? 1 : employees.length, totalRecords: records.length, present: records.filter((record) => record.status === 'PRESENT').length, late: records.filter((record) => record.status === 'LATE').length, absent: self ? 0 : 2, onLeave: self ? 0 : 2, halfDay: 0, earlyLeave: 0, notCheckedIn: 0 }); }
  if (path.includes('/reports/attendance')) { const self = demoEmployeeRecord(); const records = self ? attendance.filter((record) => record.employeeProfile.id === self.id) : attendance; return json({ totalRecords: records.length, present: records.filter((record) => record.status === 'PRESENT').length, late: records.filter((record) => record.status === 'LATE').length, absent: self ? 0 : 2, earlyDeparture: 0, attendancePercent: records.length ? 100 : 0, byStatus: [{ status: 'PRESENT', count: records.filter((record) => record.status === 'PRESENT').length }, { status: 'LATE', count: records.filter((record) => record.status === 'LATE').length }], trend: Array.from({ length: 12 }, (_, i) => ({ date: `2026-${String(i + 1).padStart(2, '0')}-15`, count: self ? (i % 3 === 0 ? 1 : 0) : 7 + i % 4 })), history: records }); }
  if (path.includes('/attendance')) { const self = demoEmployeeRecord(); const records = (self ? attendance.filter((record) => record.employeeProfile.id === self.id) : attendance).map((record) => ({ ...record, employeeProfile: record.employeeProfile })); return json({ data: records, meta: { page: 1, pageSize: 20, total: records.length, totalPages: 1 }, page: 1, pageSize: 20, total: records.length, totalPages: 1, employees: (self ? [self] : employees).map((e) => ({ ...e, attendance: records.find((r) => r.employeeProfile.id === e.id) ?? null })) }); }
  if (path.includes('/dashboard')) return json({ totalEmployees: employees.length, activeEmployees: employees.length, presentToday: 7, onLeaveToday: 2, pendingApprovals: 2, payroll: 1728000, departments, attendance, recentActivity: notifications });
  if (path.includes('/leave') || path.includes('/leave-management')) {
    const self = demoEmployeeRecord();
    const requests = self ? leaveRequests.filter((request) => request.employeeProfile.id === self.id) : leaveRequests;
    if (path.includes('/leave/approvals/pending')) {
      return json(requests.filter((request) => request.status === 'PENDING').map((request) => ({
        id: `approval-${request.id}`,
        approverId: 'user-2',
        level: 1,
        status: 'PENDING',
        leaveApplication: { ...clone(request), daysRequested: request.days, approvals: [] },
      })));
    }
    if (path.includes('balance')) {
      const profiles = self ? [self] : employees;
      const rows = demoLeaveBalances(profiles);
      const employeeId = new URL(`https://prototype.invalid${path}`).searchParams.get('employeeId');
      const leaveTypeId = new URL(`https://prototype.invalid${path}`).searchParams.get('leaveTypeId');
      const filtered = rows.filter((row) => (!employeeId || row.employeeProfileId === employeeId) && (!leaveTypeId || row.leaveTypeId === leaveTypeId));
      return json({ data: clone(filtered), items: clone(filtered), meta: { page: 1, pageSize: filtered.length, total: filtered.length, totalPages: 1 } });
    }
    if (path.includes('type')) {
      const leaveTypes = (lists['leave-types'] ?? []).map((item, index) => ({
        id: item.id ?? `lt-${index + 1}`,
        code: ['EL', 'CL', 'SL'][index] ?? `LT${index + 1}`,
        name: String(item.name ?? `Leave type ${index + 1}`),
        description: null,
        paid: true,
        annualEntitlementDays: Number(item.annualEntitlement ?? [18, 12, 10][index] ?? 10),
        carryForwardDays: 0,
        maxConsecutiveDays: null,
        advanceNoticeDays: 0,
        requiresDocument: false,
        isActive: true,
      }));
      return json({ data: clone(leaveTypes), items: clone(leaveTypes), meta: { page: 1, pageSize: leaveTypes.length, total: leaveTypes.length, totalPages: 1 } });
    }
    const applications = requests.map((request) => ({ ...clone(request), daysRequested: request.days, approvals: [] }));
    return json({ data: applications, items: applications, requests: applications, meta: { page: 1, pageSize: applications.length, total: applications.length, totalPages: 1 } });
  }
  if (path.includes('/payroll')) { const self = demoEmployeeRecord(); const records = (lists['payroll-records'] ?? []).filter((record) => !self || (record as { employeeProfile?: { id?: string } }).employeeProfile?.id === self.id); const gross = records.reduce((sum, record) => sum + Number((record as { grossPay?: number }).grossPay ?? 0), 0); const net = records.reduce((sum, record) => sum + Number((record as { netPay?: number }).netPay ?? 0), 0); return json(path.includes('dashboard') ? { totalEmployees: self ? 1 : records.length, totalGross: gross, totalNet: net, period: 'December 2026', records, summary: { grossPay: gross, netPay: net, employeeCount: self ? 1 : records.length } } : { data: records, items: records, records, periods: [{ id: 'period-2026-12', name: 'December 2026', status: 'READY' }], meta: { page: 1, pageSize: 20, total: records.length, totalPages: 1 } }); }
  if (path.includes('/subscription') || path.includes('/products') || path.includes('/plans')) return json({ subscription: { plan: { name: 'Enterprise', key: 'enterprise' }, status: 'ACTIVE', accessRestricted: false, currentPeriodEnd: '2027-01-31' }, plans: lists.plans, items: lists.plans });
  if (path.startsWith('/assets') && method === 'GET') {
    const self = demoEmployeeRecord();
    const ownAssets = (lists.assets ?? []).filter((asset) => !self || (asset as { assignedTo?: { id?: string } }).assignedTo?.id === self.id);
    const id = path.split('/').filter(Boolean).at(-1);
    if (id && id !== 'assets') { const asset = ownAssets.find((item) => item.id === id); return asset ? json(clone(asset)) : json({ message: 'Asset not found.' }, 404); }
    return json({ data: clone(ownAssets), items: clone(ownAssets), total: ownAssets.length });
  }
  if (path.includes('/global-search')) {
    const query = new URL(path, 'https://prototype.invalid').searchParams.get('q')?.trim().toLowerCase() ?? '';
    const self = demoEmployeeRecord();
    const rows: Array<{ id: string; category: string; title: string; description: string; href: string; status?: string }> = [];
    const add = (items: MockRecord[], category: string, get: (item: MockRecord) => Omit<(typeof rows)[number], 'id' | 'category'>) => {
      for (const item of items) { const result = get(item); if (!query || `${result.title} ${result.description}`.toLowerCase().includes(query)) rows.push({ id: item.id ?? `${category}-${rows.length}`, category, ...result }); }
    };
    const visibleEmployees = self ? [self as unknown as MockRecord] : employees as unknown as MockRecord[];
    const visibleAttendance = self ? attendance.filter((item) => item.employeeProfile.id === self.id) : attendance;
    const visibleLeaves = self ? leaveRequests.filter((item) => item.employee.id === self.id) : leaveRequests;
    const visiblePayroll = self ? (lists['payroll-records'] ?? []).filter((item) => (item as { employeeProfile?: { id?: string } }).employeeProfile?.id === self.id) : lists['payroll-records'] ?? [];
    const visibleProjects = self ? (lists.projects ?? []).filter((item) => (item as { members?: Array<{ user?: { id?: string } }> }).members?.some((member) => member.user?.id === self.user.id)) : lists.projects ?? [];
    const visibleTasks = self ? (lists.tasks ?? []).filter((item) => (item as { assignees?: Array<{ id?: string }> }).assignees?.some((assignee) => assignee.id === self.id)) : lists.tasks ?? [];
    const visibleAssets = self ? (lists.assets ?? []).filter((item) => (item as { assignedTo?: { id?: string } }).assignedTo?.id === self.id) : lists.assets ?? [];
    add(visibleEmployees, 'employees', (item) => ({ title: `${String(item.firstName ?? '')} ${String(item.lastName ?? '')}`.trim(), description: `${String(item.employeeId ?? '')} Â· ${String((item.department as { name?: string } | undefined)?.name ?? '')}`, href: self ? '/employee/profile' : `/employees/${item.id}` }));
    add(visibleAttendance as unknown as MockRecord[], 'attendance', (item) => ({ title: `Attendance Â· ${String((item.employeeProfile as { user?: { firstName?: string; lastName?: string } } | undefined)?.user?.firstName ?? 'Personal')} ${String((item.employeeProfile as { user?: { lastName?: string } } | undefined)?.user?.lastName ?? '')}`, description: `${String(item.date ?? '')} Â· ${String(item.status ?? '')}`, href: '/attendance', status: String(item.status ?? '') }));
    add(visibleLeaves as unknown as MockRecord[], 'leave', (item) => ({ title: `${String(item.type ?? 'Leave')} request`, description: `${String(item.startDate ?? '')} Â· ${String(item.status ?? '')}`, href: '/leave', status: String(item.status ?? '') }));
    add(visiblePayroll, 'payroll', (item) => ({ title: `Payslip Â· ${String(item.period ?? 'December 2026')}`, description: String(item.status ?? 'READY'), href: '/payroll', status: String(item.status ?? '') }));
    if (!self) add(lists.candidates ?? [], 'recruitment', (item) => ({ title: `${String(item.firstName ?? '')} ${String(item.lastName ?? '')}`, description: String(item.currentTitle ?? 'Candidate'), href: '/recruitment/candidates', status: String(item.stage ?? '') }));
    add(visibleProjects, 'projects', (item) => ({ title: String(item.name ?? ''), description: String(item.code ?? item.status ?? ''), href: `/projects/${item.id}`, status: String(item.status ?? '') }));
    add(visibleTasks, 'projects', (item) => ({ title: String(item.title ?? ''), description: String((item.project as { name?: string } | undefined)?.name ?? 'Task'), href: '/projects/tasks', status: String(item.status ?? '') }));
    if (!self) add(lists.vendors ?? [], 'vendors', (item) => ({ title: String(item.name ?? ''), description: `${String(item.category ?? '')} Â· ${String(item.city ?? '')}`, href: '/vendors', status: String(item.status ?? '') }));
    add(visibleAssets, 'assets', (item) => ({ title: String(item.name ?? ''), description: String(item.assetTag ?? ''), href: '/assets', status: String(item.status ?? '') }));
    const page = Number(new URL(path, 'https://prototype.invalid').searchParams.get('page') ?? '1') || 1;
    const limit = Number(new URL(path, 'https://prototype.invalid').searchParams.get('limit') ?? '10') || 10;
    return json({ items: rows.slice((page - 1) * limit, page * limit), total: rows.length, page, limit, hasMore: page * limit < rows.length });
  }
  if (path === '/notifications' || path.startsWith('/notifications?')) {
    const self = demoEmployeeRecord();
    return json(self ? [
      { id: 'notice-self-attendance', title: 'Attendance reminder', message: 'Remember to check out at the end of your shift.', createdAt: new Date().toISOString(), read: false },
      { id: 'notice-self-leave', title: 'Leave balance updated', message: 'Your current leave balances are ready to review.', createdAt: new Date(Date.now() - 3600000).toISOString(), read: true },
    ] : notifications);
  }
  if (path === '/engagement' || path.startsWith('/engagement?')) return json({ data: lists.announcements.map((post) => ({ id: post.id, type: 'ANNOUNCEMENT', status: 'PUBLISHED', title: post.title, content: post.body, createdAt: post.createdAt, createdBy: { firstName: 'Ananya', lastName: 'Iyer' } })), birthdays: [{ id: 'birthday-1', employeeName: 'Aarav Sharma', department: 'Engineering', date: '2026-12-22', daysUntil: 5 }], meta: { page: 1, pageSize: 5, total: 1, totalPages: 1 } });
  if (path.startsWith('/engagement/audience-options')) return json({ employees, departments, designations: employees.map((employee) => ({ id: employee.designation.id, name: employee.designation.name, department: employee.department })), roles: [{ id: 'role-employee', key: 'employee', name: 'Employee' }, { id: 'role-hr', key: 'hr_manager', name: 'HR Manager' }] });
  if (path.includes('/organization/languages')) return json([{ code: 'en', name: 'English' }, { code: 'hi', name: 'Hindi' }]);
  if (path.startsWith('/settings/personal')) {
    const session = JSON.parse(localStorage.getItem('hrm-prototype-user') ?? 'null') as { id?: string; email?: string; firstName?: string; lastName?: string; avatarUrl?: string | null } | null;
    let personal: Record<string, unknown> = {};
    try { personal = JSON.parse(localStorage.getItem('hrm-prototype-personal-settings') ?? '{}') as Record<string, unknown>; } catch { personal = {}; }
    if (path === '/settings/personal' && ['PATCH', 'PUT'].includes(method)) {
      personal = { ...personal, ...body };
      localStorage.setItem('hrm-prototype-personal-settings', JSON.stringify(personal));
      return json(personal);
    }
    if (path.endsWith('/sessions') && method === 'GET') return json([{ id: 'session-current', isCurrent: true, browser: 'This browser', createdAt: new Date().toISOString(), expiresAt: '2027-01-17T00:00:00.000Z', lastActiveAt: new Date().toISOString() }]);
    if (path.includes('/security-activity')) return json({ profile: { ...organizationUser().user, ...personal, avatarUrl: session?.avatarUrl !== undefined ? session.avatarUrl : organizationUser().user.avatarUrl }, sessions: [{ id: 'session-current', isCurrent: true, browser: 'This browser', lastActiveAt: new Date().toISOString() }], activities: [], revokedCount: 1 });
    if (path.includes('/sessions/')) return json({ success: true, revokedCount: 1 });
    if (path.endsWith('/password')) return json({ success: true, message: 'Password updated in this demo.' });
    return json({ ...personal, profilePhoto: session?.avatarUrl !== undefined ? session.avatarUrl : personal.profilePhoto ?? organizationUser().user.avatarUrl, firstName: personal.firstName ?? session?.firstName ?? organizationUser().user.firstName, lastName: personal.lastName ?? session?.lastName ?? organizationUser().user.lastName, email: session?.email ?? organizationUser().user.email, user: { ...organizationUser().user, ...personal, avatarUrl: session?.avatarUrl !== undefined ? session.avatarUrl : organizationUser().user.avatarUrl } });
  }
  if (path.includes('/settings/organization/roles')) return json([{ id: 'role-admin', name: 'Organization Admin', key: 'org_admin', permissionKeys: ['*'], isSystem: true }, { id: 'role-hr', name: 'HR Manager', key: 'hr_manager', permissionKeys: ['employees.read', 'leave.manage'], isSystem: false }]);
  if (path.includes('/settings/organization/permissions')) return json([{ key: 'employees.read', name: 'View employees' }, { key: 'leave.manage', name: 'Manage leave' }]);
  if (path === '/settings/organization' && ['PATCH', 'PUT'].includes(method)) {
    let currentSettings: Record<string, unknown> = {};
    try { currentSettings = JSON.parse(localStorage.getItem('hrm-prototype-organization-settings') ?? '{}') as Record<string, unknown>; } catch { currentSettings = {}; }
    const saved = { ...currentSettings, ...body };
    localStorage.setItem('hrm-prototype-organization-settings', JSON.stringify(saved));
    return json(saved);
  }
  if (path === '/settings/organization' || path === '/settings/organization/') {
    let saved: Record<string, unknown> = {};
    try { saved = JSON.parse(localStorage.getItem('hrm-prototype-organization-settings') ?? '{}') as Record<string, unknown>; } catch { saved = {}; }
    const logo = localStorage.getItem('hrm-prototype-company-logo');
    return json({ name: prototypeOrganization.name, companyName: prototypeOrganization.name, companyEmail: 'people@suryatech.in', slug: prototypeOrganization.slug, timezone: 'Asia/Kolkata', currency: 'INR', dateFormat: 'DD/MM/YYYY', weekStartsOn: 'MONDAY', theme: 'light', settings: {}, departments, ...saved, ...(logo ? { companyLogoRef: `company-logo:${logo}` } : {}) });
  }
  if (path === '/settings/organization/logo') return localStorage.getItem('hrm-prototype-company-logo') ? json({ companyLogoRef: `company-logo:${localStorage.getItem('hrm-prototype-company-logo')}` }) : json({ message: 'No organization logo uploaded.' }, 404);
  if (path.includes('/settings/platform')) return json({ companyName: 'Suryatech Industries Pvt Ltd', timezone: 'Asia/Kolkata', currency: 'INR', features: {} });
  if (path.includes('/recruitment/public-analytics')) return json([{ month: 'Dec', views: 240, applications: 36 }]);
  if (path.includes('/recruitment')) return json(path.includes('/applications') ? lists.applications : { items: lists[resourceFor(path)] ?? [], data: lists[resourceFor(path)] ?? [], candidates: lists.candidates, applications: lists.applications, interviews: lists.interviews ?? [], offers: lists.offers ?? [], total: (lists[resourceFor(path)] ?? []).length, page: 1, pageSize: 100, meta: { page: 1, pageSize: 100, total: (lists[resourceFor(path)] ?? []).length, totalPages: 1 } });
  if (path.includes('/projects')) {
    const route = new URL(path, 'https://prototype.invalid').pathname;
    const key = route.includes('/tasks') ? 'tasks' : resourceFor(route);
    const self = demoEmployeeRecord();
    const ownProjects = (lists.projects ?? []).filter((project) => !self || (project as { members?: Array<{ user?: { id?: string } }> }).members?.some((member) => member.user?.id === self.user.id));
    const value = key === 'projects' && self ? ownProjects : lists[key] ?? [];
    if (route === '/projects/stats' || route === '/projects/stats/summary') {
      const visibleProjects = self ? ownProjects : lists.projects ?? [];
      const visibleTasks = self ? (lists.tasks ?? []).filter((task) => (task as { assignees?: Array<{ id?: string }> }).assignees?.some((assignee) => assignee.id === self.id)) : lists.tasks ?? [];
      const completedProjects = visibleProjects.filter((project) => (project as { status?: string }).status === 'COMPLETED');
      const activeProjects = visibleProjects.filter((project) => (project as { status?: string }).status === 'IN_PROGRESS');
      const completedTasks = visibleTasks.filter((task) => (task as { status?: string }).status === 'COMPLETED');
      return json({ projects: visibleProjects.length, activeProjects: activeProjects.length, completedProjects: completedProjects.length, overdueProjects: 0, totalTasks: visibleTasks.length, completedTasks: completedTasks.length, inProgressTasks: visibleTasks.filter((task) => (task as { status?: string }).status === 'IN_PROGRESS').length, overdueTasks: 0, assignedTasks: self ? visibleTasks.length : visibleTasks.filter((task) => Boolean((task as { assignees?: unknown[] }).assignees?.length)).length, projectProgress: visibleProjects.map((project) => ({ id: project.id, name: project.name, code: project.code, status: project.status, deadline: (project as { dueDate?: string }).dueDate ?? null, totalTasks: (project as { taskCount?: number }).taskCount ?? 0, completedTasks: (project as { completedCount?: number }).completedCount ?? 0, progress: (project as { progress?: number }).progress ?? 0 })), upcomingDeadlines: [], recentActivity: [] });
    }
    const id = route.split('/').filter(Boolean).at(-1);
    if (method === 'GET' && key === 'projects' && id && id !== 'projects') { const item = ownProjects.find((project) => (project as { id?: string }).id === id); return item ? json(clone(item)) : json({ message: 'Project not found.' }, 404); }
    if (key === 'tasks' && self) {
      const ownTasks = (lists.tasks ?? []).filter((task) => (task as { assignees?: Array<{ id?: string }> }).assignees?.some((assignee) => assignee.id === self.id));
      return json(clone(ownTasks));
    }
    return json(key === 'projects' ? { items: clone(value), projects: clone(value), total: value.length } : clone(value));
  }
  if (path.includes('/performance')) {
    const route = new URL(path, 'https://prototype.invalid').pathname;
    const self = demoEmployeeRecord();
    const all = lists.performance ?? [];
    const visible = all.filter((record) => !self || (record as { employeeProfile?: { id?: string } }).employeeProfile?.id === self.id);
    const id = route.split('/').filter(Boolean).at(-1);
    if (method === 'GET' && id && id !== 'performance') {
      const item = visible.find((record) => record.id === id);
      return item ? json(clone(item)) : json({ message: 'Review not found.' }, 404);
    }
    if (method === 'PATCH' && id && id !== 'performance' && !self) {
      const index = all.findIndex((record) => record.id === id);
      if (index >= 0) { all[index] = { ...all[index], ...body }; return json(clone(all[index])); }
      return json({ message: 'Review not found.' }, 404);
    }
    if (method === 'POST' && !self) {
      const employee = employees.find((record) => record.id === body.employeeId) ?? employees[1]!;
      const created = { id: `review-demo-${Date.now()}`, employeeProfile: employee, cycle: String(body.cycle ?? '2026 Annual Review'), status: 'NOT_STARTED', rating: Number(body.rating ?? 0), goals: Number(body.goals ?? 3), updatedAt: new Date().toISOString().slice(0, 10) };
      all.unshift(created);
      return json(created, 201);
    }
    return json({ items: clone(visible), total: visible.length });
  }
  if (path.includes('/reports')) { const self = demoEmployeeRecord(); const rows = self ? [self] : employees; return json({ employees: rows.length, headcount: rows.length, attendance: self ? 100 : 87.5, departments: self ? [{ ...self.department, count: 1 }] : departments.map((d) => ({ ...d, count: 3 })), data: rows.map((employee) => self ? { employeeId: employee.employeeId, department: employee.department, employmentStatus: employee.employmentStatus } : employee) }); }
  if (path.includes('/email-management/templates')) return json(lists['email-templates']);
  if (path.includes('/employee/profile') || path.includes('/auth/me')) { const self = demoEmployeeRecord(); return json(self ? { ...self, user: self.user } : organizationUser()); }
  if (path.includes('/employee')) { const self = demoEmployeeRecord(); const records = self ? [self] : employees; return json({ items: records, data: records, meta: { page: 1, pageSize: 20, total: records.length, totalPages: 1 } }); }
  // Platform administration uses local fixtures so the complete prototype
  // remains usable without an API server.
  if (path.startsWith('/platform/')) {
    const now = new Date().toISOString();
    const organization = { id: prototypeOrganization.id, name: prototypeOrganization.name, email: 'people@suryatech.in', slug: prototypeOrganization.slug, status: 'ACTIVE', createdAt: '2024-04-15T09:00:00.000Z', updatedAt: now, _count: { memberships: employees.length, employeeProfiles: employees.length } };
    const plans = [{ id: 'plan-1', key: 'enterprise', name: 'Enterprise', description: 'Complete HR operations for growing organizations.', isActive: true, product: { slug: 'people-pilot-hrm', name: 'People Pilot HRM', isActive: true }, entitlements: { maxEmployees: 500, maxStorageMb: 50000, modules: ['employees', 'attendance', 'leave', 'payroll', 'recruitment', 'projects', 'documents', 'reports'] }, prices: [{ id: 'price-monthly', billingInterval: 'MONTHLY', amountMinor: 249900, currency: 'INR', version: 1, isActive: true }] }];
    const users = [{ id: 'demo-platform-admin', email: 'devika.shah@demo.suryatech.in', firstName: 'Devika', lastName: 'Shah', timeZone: 'Asia/Kolkata', locale: 'en', isActive: true, createdAt: '2024-01-01T09:00:00.000Z', updatedAt: now, platformRole: { id: 'platform-admin-role', key: 'platform_admin', name: 'Platform Admin', scope: 'PLATFORM' } }];
    const parts = path.split('/').filter(Boolean);
    if (path === '/platform/me') return json({ ...users[0], platformPermissions: ['platform.tenants.view', 'platform.tenants.manage', 'platform.plans.manage'] });
    if (path === '/platform/overview') return json({ totalOrganizations: 1, activeOrganizations: 1, suspendedOrganizations: 0, totalUsers: employees.length, totalEmployees: employees.length, activeSubscriptions: 1, trialSubscriptions: 0, expiredSubscriptions: 0, expiringSubscriptions: 0, availablePlans: 1, pendingPayments: 0, successfulPayments: 1, failedPayments: 0, verifiedRevenueMinor: 249900, planDistribution: [{ id: 'plan-1', key: 'enterprise', name: 'Enterprise', count: 1 }], recentOrganizations: [organization], recentSubscriptions: [{ id: 'subscription-1', status: 'ACTIVE', updatedAt: now, organization: { id: organization.id, name: organization.name }, plan: { key: 'enterprise', name: 'Enterprise' }, price: { billingInterval: 'MONTHLY', amountMinor: 249900, currency: 'INR' } }], recentPayments: [], recentActivities: [], monthlyMetrics: [{ month: 'Dec 2026', organizations: 1, subscriptions: 1, users: employees.length, verifiedPayments: 1, revenueMinor: 249900 }] });
    if (path.startsWith('/platform/organizations/') && path.includes('/leave-types')) return json({ organization: { id: organization.id, name: organization.name }, data: [] });
    if (path.startsWith('/platform/organizations/') && path.includes('/subscription')) return json({ id: 'subscription-1', organizationId: organization.id, planId: 'plan-1', status: 'ACTIVE', startsAt: '2026-01-01T00:00:00.000Z', plan: plans[0], price: plans[0]!.prices[0], usage: { registeredUsers: employees.length, employeeCount: employees.length, seatLimit: 500, employeeLimit: 500, availableSeats: 470, availableEmployees: 470, billingInterval: 'MONTHLY', billingTotalMinor: 249900, monthlyTotalMinor: 249900 } });
    if (path.startsWith('/platform/organizations/') && parts.length === 3) return json(organization);
    if (path.startsWith('/platform/organizations')) return json({ data: [organization], meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 } });
    if (path.startsWith('/platform/users')) return json(parts.length > 2 ? users[0] : { data: users, meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 } });
    if (path === '/platform/roles') return json([{ id: 'platform-admin-role', key: 'platform_admin', name: 'Platform Admin' }]);
    if (path.startsWith('/platform/plans/modules')) return json(['employees', 'attendance', 'leave', 'payroll', 'recruitment', 'projects', 'documents', 'reports'].map((key) => ({ key, label: key.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) })));
    if (path.startsWith('/platform/plans')) return json(parts.length > 2 ? plans[0] : plans);
    if (path.startsWith('/platform/subscriptions')) return json({ data: [{ organization, subscription: { id: 'subscription-1', organizationId: organization.id, planId: 'plan-1', status: 'ACTIVE', startsAt: '2026-01-01T00:00:00.000Z', plan: plans[0], price: plans[0]!.prices[0] } }], meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 } });
    if (path.startsWith('/platform/audit-logs')) return json({ data: [{ id: 'platform-audit-1', action: 'organization.created', entityType: 'Organization', entityId: organization.id, createdAt: now }], meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 } });
    return json({ data: [], items: [], total: 0, meta: { page: 1, pageSize: 20, total: 0, totalPages: 1 } });
  }
  const key = resourceFor(path);
  const values = key ? lists[key] ?? [] : [];
  const last = path.split('/').filter(Boolean).at(-1) ?? '';
  if (method === 'GET') {
    if (key && last !== key && values.length) return json(clone(values.find((v) => v.id === last) ?? values[0]));
    if (key === 'employees' || key === 'employee-profiles') return json({ data: clone(values), items: clone(values), meta: { page: 1, pageSize: 20, total: values.length, totalPages: 1 } });
    return json({ data: clone(values), items: clone(values), results: clone(values), total: values.length });
  }
  if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
    const lastId = path.split('/').filter(Boolean).at(-1);
    const index = values.findIndex((item) => item.id === lastId);
    if (method === 'POST') { const created = { id: `${key || 'item'}-${Date.now()}`, status: 'ACTIVE', ...body }; if (key) values.unshift(created); return json(created, 201); }
    if (index >= 0) { values[index] = { ...values[index], ...body }; return json(values[index]); }
    return json({ success: true, status: 'UPDATED', message: 'Saved in this prototype session.' });
  }
  if (method === 'DELETE') { const index = values.findIndex((item) => item.id === last); if (index >= 0) values.splice(index, 1); return json({ success: true }); }
  return json({ success: true, id: 'demo-reference-2026', referenceNumber: 'STI-APP-2026-0042', status: 'COMPLETED', message: 'Action simulated for this prototype.' });
}

let installed = false;
export function installPrototypeFetch() {
  if (typeof window === 'undefined' || installed) return;
  installed = true;
  restoreLists();
  const original = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    let url: URL;
    try { url = new URL(rawUrl, window.location.origin); } catch { return original(input, init); }
    const isPrototypeRequest = url.pathname.startsWith('/__mock_api__') || url.hostname === 'localhost' && url.port === '4000' || url.pathname.startsWith('/api/auth') || url.pathname.startsWith('/api/verify-email');
    if (!isPrototypeRequest) return original(input, init);
    const pathname = url.pathname.replace(/^\/__mock_api__/, '') || '/';
    const request = init ?? {};
    const response = responseFor(`${pathname}${url.search}`, request);
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes((request.method ?? 'GET').toUpperCase())) saveLists();
    return response;
  };
}
