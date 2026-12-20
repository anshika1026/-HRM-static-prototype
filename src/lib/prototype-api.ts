import { attendance, candidates, demoAssets, demoPolicies, demoTasks, departments, employees, leaveRequests, mockLists, notifications, prototypeOrganization, subscriptionPlans } from './prototype-data';

type MockRecord = { id?: string; [key: string]: unknown };
const lists: Record<string, MockRecord[]> = Object.fromEntries(Object.entries(mockLists).map(([key, value]) => [key, [...value] as MockRecord[]]));
lists.assets = [...demoAssets];
lists.tasks = [...demoTasks];
lists.policies = [...demoPolicies];
lists['policy-categories'] = [
  { id: 'policy-category-ethics', name: 'Workplace conduct', description: 'Ethics and respectful workplace standards.', icon: 'shield-check', color: 'violet', isSystem: true, policyCount: 1, publishedCount: 1, pendingAcknowledgements: 12, totalAssigned: employees.length },
  { id: 'policy-category-security', name: 'Information security', description: 'Data protection and security requirements.', icon: 'lock', color: 'red', isSystem: true, policyCount: 1, publishedCount: 1, pendingAcknowledgements: 12, totalAssigned: employees.length },
  { id: 'policy-category-people', name: 'People operations', description: 'Employment, leave, and attendance guidance.', icon: 'users', color: 'green', isSystem: false, policyCount: 1, publishedCount: 0, pendingAcknowledgements: 0, totalAssigned: 0 },
];
lists['policy-fields'] = [];
lists['policy-audit'] = [{ id: 'policy-audit-1', action: 'policy.published', entityType: 'Policy', entityId: 'policy-1', createdAt: '2026-04-01T09:00:00.000Z', user: { firstName: 'Ananya', lastName: 'Iyer' } }];
const storageKey = 'hrm-prototype-demo-data-v1';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const clone = <T,>(value: T): T => structuredClone(value);
function restoreLists() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Record<string, MockRecord[]> | null;
    if (!saved || typeof saved !== 'object') return;
    for (const [key, value] of Object.entries(saved)) if (Array.isArray(value)) {
      const base = lists[key] ?? [];
      const savedById = new Map(value.filter((item): item is MockRecord => Boolean(item && typeof item === 'object' && 'id' in item)).map((item) => [String(item.id), item]));
      const baseIds = new Set(base.map((item) => item.id).filter(Boolean));
      lists[key] = [...base.map((item) => ({ ...item, ...(savedById.get(String(item.id)) ?? {}) })), ...value.filter((item): item is MockRecord => Boolean(item && typeof item === 'object' && (!('id' in item) || !baseIds.has(String(item.id)))))];
    }
    const baseAttendance = new Map(attendance.map((item) => [item.id, item]));
    for (const key of ['attendance', 'attendance-records']) {
      if (!lists[key]) continue;
      lists[key] = (lists[key] ?? []).map((item) => {
        if (item.locationSource !== 'DEMO' && !String(item.locationAddress ?? '').toLowerCase().includes('demo office area')) return item;
        return { ...(baseAttendance.get(String(item.id)) ?? item), ...item, ...(baseAttendance.get(String(item.id)) ?? {}) };
      });
    }
    // Restore newly added mock employees into the shared selector fixtures.
    for (const item of lists.employees ?? []) {
      if (!employees.some((employee) => employee.id === item.id)) employees.push(item as unknown as typeof employees[number]);
    }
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
function demoSession() {
  try { return JSON.parse(localStorage.getItem('hrm-prototype-user') ?? 'null') as { role?: string; id?: string; permissions?: string[] } | null; }
  catch { return null; }
}
function canDemo(permission: string) {
  const session = demoSession();
  return session?.role === 'org_admin' || session?.permissions?.includes('*') === true || session?.permissions?.includes(permission) === true;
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
  return { user: { id: employee.user.id, email: employee.user.email, firstName: employee.firstName, lastName: employee.lastName, avatarUrl: employee.user.avatarUrl, locale: 'en' }, organization: prototypeOrganization, role, permissions: ['*', 'attendance.checkin', 'leave.manage.types', 'projects.manage'], planModules: [...subscriptionPlans.find((plan) => plan.key === 'enterprise')!.entitlements.modules], subscriptionPlanKey: 'enterprise', subscriptionStatus: 'ACTIVE', subscriptionAccessRestricted: false };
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
    const self = demoEmployeeRecord();
    const taskRecord = key === 'tasks' && index >= 0 ? collection[index]! : null;
    const assignedTask = Boolean(taskRecord && (taskRecord.assignees as Array<{ id?: string }> | undefined)?.some((assignee) => assignee.id === self?.id));
    const relatedProject = taskRecord ? (lists.projects ?? []).find((project) => project.id === taskRecord.projectId) : null;
    const projectMember = Boolean(self && (relatedProject?.members as Array<{ user?: { id?: string } }> | undefined)?.some((member) => member.user?.id === self.user.id));
    const canInteract = canDemo('projects.manage') || assignedTask || projectMember;
    if (!canDemo('projects.manage') && !(method === 'PATCH' && assignedTask) && !(method === 'POST' && key === 'tasks' && parts.includes('comments') && canInteract)) return json({ message: 'Your role cannot manage this project or task.' }, 403);
    if (key === 'tasks' && parts.includes('comments') && method === 'POST' && taskRecord) { const employee = self ?? employees[1]!; const comments = (taskRecord.comments as MockRecord[] | undefined) ?? []; const created = { id: `comment-${Date.now()}`, body: String(body.body ?? ''), createdAt: new Date().toISOString(), author: { firstName: employee.firstName, lastName: employee.lastName } }; comments.push(created); taskRecord.comments = comments; return json(clone(created), 201); }
    if (method === 'POST') {
      if (key === 'tasks') { const project = (lists.projects ?? []).find((item) => item.id === body.projectId); if (!project) return json({ message: 'Select a valid project for this task.' }, 400); const assignee = employees.find((employee) => employee.id === body.assigneeIds?.[0] || employee.user.id === body.assigneeIds?.[0]) ?? employees[0]!; const task = { id: `task-${Date.now()}`, title: body.title, description: body.description ?? null, status: body.status ?? 'TODO', priority: body.priority ?? 'MEDIUM', progress: 0, projectId: project.id, project: { id: project.id, name: project.name, code: project.code }, dueDate: body.dueDate ?? null, startDate: body.startDate ?? null, estimatedHours: body.estimatedHours ?? null, assignees: [assignee], comments: [], attachments: [] } as MockRecord; collection.unshift(task); return json(clone(task), 201); }
      const manager = employees.find((employee) => employee.user.id === body.managerId) ?? null;
      const memberIds = Array.isArray(body.memberIds) ? body.memberIds as string[] : [];
      const members = employees.filter((employee) => memberIds.includes(employee.user.id)).map((employee) => ({ user: employee.user }));
      const project = { id: `project-${Date.now()}`, code: body.code ?? `STI-PROJ-${String(collection.length + 1).padStart(4, '0')}`, description: null, priority: 'MEDIUM', tags: [], color: null, managerId: body.managerId ?? null, manager: manager ? { id: manager.user.id, firstName: manager.firstName, lastName: manager.lastName } : null, members, startDate: null, deadline: body.deadline ?? body.dueDate ?? null, progress: 0, taskCount: 0, completedCount: 0, status: 'PLANNING', createdAt: new Date().toISOString(), ...body } as MockRecord; delete project.memberIds; collection.unshift(project); return json(clone(project), 201);
    }
    if (method === 'DELETE') { if (index >= 0) collection.splice(index, 1); return json({ success: true }); }
    if (index >= 0) {
      const updated = { ...collection[index]!, ...body } as MockRecord;
      if (key === 'tasks' && Array.isArray(body.assigneeIds)) updated.assignees = employees.filter((employee) => (body.assigneeIds as string[]).includes(employee.id) || (body.assigneeIds as string[]).includes(employee.user.id));
      if (key === 'projects' && Array.isArray(body.memberIds)) updated.members = employees.filter((employee) => (body.memberIds as string[]).includes(employee.user.id)).map((employee) => ({ user: employee.user }));
      if (key === 'projects' && Object.hasOwn(body, 'managerId')) { const manager = employees.find((employee) => employee.user.id === body.managerId); updated.manager = manager ? { id: manager.user.id, firstName: manager.firstName, lastName: manager.lastName } : null; }
      delete updated.assigneeIds; delete updated.memberIds;
      collection[index] = updated; return json(clone(updated));
    }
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
  if (path === '/employees/departments') return json(clone(departments));
  if (path === '/employees/branches') return json(clone([...new Map(employees.map((employee) => [employee.branch.id, employee.branch])).values()]));
  if (path === '/employees/designations') return json(clone([...new Map(employees.map((employee) => [employee.designation.id, { ...employee.designation, departmentId: employee.department.id }])).values()]));
  if (path === '/employees/profile-options') return json([]);
  if (path === '/employees' && method === 'POST') {
    if (!canDemo('employees.create')) return json({ message: 'Your role cannot create employee records.' }, 403);
    const firstName = String(body.firstName ?? '').trim();
    const lastName = String(body.lastName ?? '').trim();
    const email = String(body.workEmail ?? '').trim().toLowerCase();
    const department = departments.find((item) => item.id === body.departmentId);
    const designation = employees.find((item) => item.designation.id === body.designationId)?.designation;
    const branch = employees.find((item) => item.branch.id === body.branchId)?.branch;
    if (!firstName || !lastName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !body.hireDate || !body.employmentType || !department || !designation || !branch) return json({ message: 'Complete the required name, work email, joining date, employment type, department, designation, and branch fields.' }, 400);
    if (employees.some((item) => item.email.toLowerCase() === email)) return json({ message: 'An employee with this work email already exists.' }, 409);
    const numericIds = employees.map((item) => Number(item.employeeId.match(/(\d+)$/)?.[1] ?? 0));
    const employeeId = String(body.employeeId ?? '').trim() || `EMP-${String(Math.max(1000, ...numericIds) + 1).padStart(4, '0')}`;
    if (employees.some((item) => item.employeeId.toLowerCase() === employeeId.toLowerCase())) return json({ message: 'This employee ID is already in use.' }, 409);
    const manager = employees.find((item) => item.id === body.managerId || item.user.id === body.managerId);
    const created = {
      id: `employee-${Date.now()}`, employeeId, firstName, lastName, name: `${firstName} ${lastName}`, email,
      phone: String(body.phone ?? ''), department: clone(department), designation: clone(designation), branch: clone(branch),
      departmentId: department.id, designationId: designation.id, branchId: branch.id, manager: manager ? `${manager.firstName} ${manager.lastName}` : null,
      employmentType: String(body.employmentType), employmentStatus: String(body.employmentStatus ?? 'ACTIVE'), status: String(body.employmentStatus ?? 'ACTIVE'),
      hireDate: String(body.hireDate), joiningDate: String(body.hireDate), salary: 0, annualSalary: 0, organizationId: prototypeOrganization.id,
      employeeRole: 'Employee', profileDetails: (body.profileDetails && typeof body.profileDetails === 'object' ? body.profileDetails : {}) as Record<string, unknown>,
      user: { id: `user-${Date.now()}`, firstName, lastName, email, avatarUrl: null }, organization: prototypeOrganization,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
    employees.push(created);
    for (const key of ['employees', 'employee-profiles', 'organization-members']) {
      const collection = lists[key] ?? (lists[key] = []);
      collection.unshift(created);
    }
    saveLists();
    return json(clone(created), 201);
  }
  if (path === '/employees/stats' || path.startsWith('/employees/stats?')) {
    const self = demoEmployeeRecord();
    const rows = self ? [self] : employees;
    const active = rows.filter((employee) => employee.employmentStatus === 'ACTIVE').length;
    const onLeave = rows.filter((employee) => employee.employmentStatus === 'LEAVE_WITHOUT_PAY').length;
    const month = new Date().toISOString().slice(0, 7);
    const newJoiners = rows.filter((employee) => String(employee.hireDate ?? '').startsWith(month)).length;
    return json({ total: rows.length, active, onLeave, newJoiners, totalEmployees: rows.length });
  }
  if (path.startsWith('/employees/')) {
    const parts = path.split('/').filter(Boolean);
    const employee = employees.find((item) => item.id === parts[1] || item.employeeId === parts[1]);
    if (!employee) return json({ message: 'Employee not found.' }, 404);
    if (method === 'GET' && (parts.length === 2 || parts[2] === 'profile')) { const record = employee as unknown as MockRecord; return json(clone({ ...record, organization: prototypeOrganization, profileDetails: record.profileDetails ?? {}, manager: typeof record.manager === 'string' ? employees.find((item) => `${item.firstName} ${item.lastName}` === record.manager) ?? null : record.manager })); }
    if (method === 'PATCH' && parts[2] === 'status') { if (!canDemo('employees.update')) return json({ message: 'Your role cannot update employees.' }, 403); Object.assign(employee, { employmentStatus: body.status, status: body.status, updatedAt: new Date().toISOString() }); saveLists(); return json(clone(employee)); }
    if (method === 'PATCH' && parts.length === 2) { if (!canDemo('employees.update')) return json({ message: 'Your role cannot update employees.' }, 403); Object.assign(employee, { ...body, updatedAt: new Date().toISOString() }); saveLists(); return json(clone(employee)); }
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
  if (path === '/api/v1/products' || path === '/api/v1/products/') return json([{ id: 'product-hrm', slug: 'hrm', name: 'Suryatech HRM', description: 'A connected people operations workspace for growing teams.', plans: subscriptionPlans }]);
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
  if (path.startsWith('/policies')) {
    const sessionRole = demoSession()?.role;
    if (sessionRole === 'platform_admin') return json({ message: 'Policy compliance is managed within an organization workspace.' }, 403);
    if (writeMethods.includes(method) && !path.includes('/acknowledge') && !canDemo('policies.manage')) return json({ message: 'Your role cannot manage company policies.' }, 403);
    const policyParts = path.split('/').filter(Boolean);
    const employeeRead = sessionRole === 'employee' && method === 'GET' && policyParts.length >= 2 && !['dashboard', 'categories', 'fields', 'audience-options', 'acknowledgements', 'audit'].includes(policyParts[1]!);
    if (sessionRole === 'employee' && !path.startsWith('/policies/mine') && !employeeRead && !path.includes('/acknowledge')) return json({ message: 'Employees can only view policies assigned to their account.' }, 403);
    const policyRows = lists.policies ?? [];
    const categories = lists['policy-categories'] ?? [];
    const fields = lists['policy-fields'] ?? [];
    const query = new URL(path, 'https://prototype.invalid').searchParams;
    if (path === '/policies/categories' && method === 'GET') return json(clone(categories));
    if (path === '/policies/fields' && method === 'GET') return json(clone(fields));
    if (path === '/policies/audience-options') return json({ departments, designations: employees.map((employee) => employee.designation), employees: employees.map((employee) => ({ id: employee.id, employeeId: employee.employeeId, user: employee.user })), roles: [{ id: 'role-org-admin', name: 'Organization Admin', key: 'org_admin' }, { id: 'role-hr', name: 'HR Manager', key: 'hr_manager' }, { id: 'role-employee', name: 'Employee', key: 'employee' }] });
    if (path === '/policies/mine') return json(clone(policyRows.filter((item) => item.status === 'PUBLISHED')));
    if (path.startsWith('/policies/dashboard')) {
      const published = policyRows.filter((item) => item.status === 'PUBLISHED');
      const assigned = published.length * employees.length;
      const accepted = Math.min(12, assigned);
      const pending = assigned - accepted;
      const overdue = published.reduce((count, item) => count + (item.acknowledgementDeadline && item.acknowledgementDeadline < new Date().toISOString().slice(0, 10) ? Math.max(0, employees.length - 12) : 0), 0);
      return json({ stats: { totalPolicies: policyRows.length, publishedPolicies: published.length, draftPolicies: policyRows.filter((item) => item.status === 'DRAFT').length, archivedPolicies: policyRows.filter((item) => item.status === 'ARCHIVED').length, totalAssigned: assigned, acceptedAcknowledgements: accepted, pendingAcknowledgements: pending, overdueAcknowledgements: overdue, completionPercent: assigned ? Math.round(accepted / assigned * 100) : 0 }, categoryDistribution: categories.map((category) => ({ id: category.id, name: category.name, color: category.color, count: policyRows.filter((item) => item.categoryId === category.id).length, published: policyRows.filter((item) => item.categoryId === category.id && item.status === 'PUBLISHED').length })), departmentCompletion: departments.map((department) => ({ id: department.id, name: department.name, assigned: published.length * 3, accepted: Math.min(published.length * 3, 12), completion: published.length ? Math.round(Math.min(published.length * 3, 12) / (published.length * 3) * 100) : 100 })), pendingEmployees: employees.slice(0, 4).map((employee, index) => ({ employee: { employeeId: employee.employeeId, user: employee.user, department: employee.department }, policyTitle: published[index % Math.max(published.length, 1)]?.title ?? 'Policy acknowledgement', reference: published[index % Math.max(published.length, 1)]?.reference ?? 'POL-HR-001', version: 1, deadline: '2027-01-15', status: 'PENDING' })), revisionHistory: policyRows.map((item) => ({ policyId: item.policyId, reference: item.reference, title: item.title, version: item.version, revisionNotes: item.revisionNotes, author: `${(item.author as { firstName?: string })?.firstName ?? 'People'} ${(item.author as { lastName?: string })?.lastName ?? 'Operations'}`, createdAt: item.createdAt })) });
    }
    if (path.startsWith('/policies/acknowledgements')) {
      const acknowledgements = policyRows.filter((version) => version.status === 'PUBLISHED').flatMap((version) => employees.map((employee, index) => ({ id: `ack-${employee.id}-${version.id}`, acknowledgedAt: index < 6 ? '2026-12-10T09:00:00.000Z' : null, employeeProfile: { id: employee.id, employeeId: employee.employeeId, department: employee.department, user: { ...employee.user } }, version: { id: version.id, version: version.version, title: version.title, acknowledgementDeadline: version.acknowledgementDeadline, policy: { id: version.policyId, reference: version.reference } } }))).filter((item) => query.get('status') === 'accepted' ? Boolean(item.acknowledgedAt) : query.get('status') === 'overdue' ? !item.acknowledgedAt && Boolean(item.version.acknowledgementDeadline && item.version.acknowledgementDeadline < new Date().toISOString().slice(0, 10)) : !item.acknowledgedAt);
      return json({ data: acknowledgements, meta: { page: 1, limit: 100, total: acknowledgements.length, totalPages: 1 } });
    }
    if (path.startsWith('/policies/audit')) return json({ data: clone(lists['policy-audit'] ?? []), meta: { page: 1, limit: 100, total: (lists['policy-audit'] ?? []).length, totalPages: 1 } });
    if (path === '/policies' || path.startsWith('/policies?')) {
      const filtered = policyRows.filter((item) => (!query.get('status') || item.status === query.get('status')) && (!query.get('categoryId') || item.categoryId === query.get('categoryId')) && (!query.get('q') || `${item.title} ${item.reference} ${item.description}`.toLowerCase().includes(query.get('q')!.toLowerCase())));
      return json({ data: clone(filtered), meta: { page: 1, limit: 100, total: filtered.length, totalPages: 1 } });
    }
    const parts = path.split('/').filter(Boolean);
    const policyId = parts[1];
    let policy = policyRows.find((item) => item.policyId === policyId || item.id === policyId);
    if (policy && parts.includes('versions')) policy = policyRows.find((item) => item.policyId === policyId && (parts[parts.indexOf('versions') + 1] === item.id || parts[parts.indexOf('versions') + 1] === String(item.version))) ?? policy;
    if (sessionRole === 'employee' && policy && policy.status !== 'PUBLISHED') return json({ message: 'Policy record not found.' }, 404);
    if (parts.includes('document') && policy && method === 'POST') { const form = init.body instanceof FormData ? init.body : null; const file = form?.get('file'); if (file instanceof File) { policy.documentName = file.name; policy.documentMimeType = file.type || 'application/octet-stream'; policy.documentSize = file.size; policy.storageKey = `demo-document-${policy.id}`; } return json(clone(policy), 201); }
    if (parts.includes('document') && policy && method === 'GET') return new Response(String(policy.content ?? 'Demo policy document'), { status: 200, headers: { 'content-type': String(policy.documentMimeType ?? 'text/plain') } });
    if (policy && method === 'GET') return json(clone(policy));
    if (method === 'POST' && parts.at(-1) === 'publish' && policy) { policy.status = 'PUBLISHED'; policy.displayStatus = 'PUBLISHED'; policy.publishedAt = new Date().toISOString(); return json(clone(policy)); }
    if (method === 'POST' && parts.at(-1) === 'archive' && policy) { policy.status = 'ARCHIVED'; policy.displayStatus = 'ARCHIVED'; return json(clone(policy)); }
    if (method === 'POST' && parts.at(-1) === 'acknowledge' && policy) { policy.acknowledgementStatus = 'ACKNOWLEDGED'; policy.readAt = new Date().toISOString(); return json({ success: true }); }
    if (method === 'POST' && parts[1] === 'categories') { const created = { id: `policy-category-${Date.now()}`, isSystem: false, policyCount: 0, publishedCount: 0, pendingAcknowledgements: 0, totalAssigned: 0, ...body }; categories.unshift(created); return json(created, 201); }
    if ((method === 'PATCH' || method === 'DELETE') && parts[1] === 'categories') { const index = categories.findIndex((item) => item.id === parts[2]); if (index < 0) return json({ message: 'Policy category not found.' }, 404); if (method === 'DELETE') { categories[index]!.archivedAt = new Date().toISOString(); return json({ success: true }); } Object.assign(categories[index]!, body); return json(clone(categories[index])); }
    if (method === 'POST' && parts[1] === 'fields') { const created = { id: `policy-field-${Date.now()}`, position: fields.length, isActive: true, ...body }; fields.push(created); return json(created, 201); }
    if (method === 'PATCH' && parts[1] === 'fields' && parts[2] === 'reorder') { const order = Array.isArray(body.fields) ? body.fields as Array<{ id: string; position: number }> : []; for (const item of order) { const field = fields.find((entry) => entry.id === item.id); if (field) field.position = item.position; } return json(clone(fields)); }
    if ((method === 'PATCH' || method === 'DELETE') && parts[1] === 'fields' && parts[2] !== 'reorder') { const field = fields.find((item) => item.id === parts[2]); if (!field) return json({ message: 'Policy field not found.' }, 404); if (method === 'DELETE') { field.isActive = false; return json({ success: true }); } Object.assign(field, body); return json(clone(field)); }
    if (method === 'POST' && parts[1] && parts[1] !== 'categories' && parts[1] !== 'fields' && parts.at(-1) === 'versions') { const original = policyRows.find((item) => item.policyId === parts[1]); if (!original) return json({ message: 'Policy not found.' }, 404); const revision = { ...clone(original), id: `policy-version-${Date.now()}`, version: Number(original.version) + 1, status: 'DRAFT', displayStatus: 'DRAFT', publishedAt: null, createdAt: new Date().toISOString(), revisionNotes: (body as { revisionNotes?: string }).revisionNotes ?? 'New draft revision', policy: { id: original.policyId, reference: original.reference, currentVersion: Number(original.version) + 1 } }; policyRows.unshift(revision); return json(clone(revision), 201); }
    if (method === 'POST' && parts.length === 1) { const reference = String(body.reference || `POL-DEMO-${String(policyRows.length + 1).padStart(3, '0')}`); const created = { id: `policy-version-${Date.now()}`, policyId: `policy-${Date.now()}`, organizationId: prototypeOrganization.id, version: 1, reference, description: null, category: { name: categories.find((item) => item.id === body.categoryId)?.name ?? 'People operations', color: 'slate' }, status: 'DRAFT', displayStatus: 'DRAFT', acknowledgementRequired: false, allEmployees: true, customValues: {}, departments: [], designations: [], employees: [], roles: [], author: { firstName: 'Ananya', lastName: 'Iyer' }, createdAt: new Date().toISOString(), ...body }; (created as MockRecord).policy = { id: created.policyId, reference, currentVersion: 1 }; policyRows.unshift(created as MockRecord); return json(created, 201); }
    if (policy && method === 'PATCH') { Object.assign(policy, body); return json(clone(policy)); }
    return json({ message: 'Policy record not found.' }, 404);
  }
  if (path.startsWith('/lifecycle/')) {
    const sessionRole = demoSession()?.role;
    if (sessionRole === 'platform_admin' || !sessionRole) return json({ message: 'This lifecycle workspace is not available to this account.' }, 403);
    if (sessionRole === 'employee' && !path.startsWith('/lifecycle/me')) return json({ message: 'Employees can only view their own lifecycle records.' }, 403);
    if (sessionRole !== 'employee' && !canDemo('lifecycle.view') && !canDemo('lifecycle.manage')) return json({ message: 'Your role cannot access lifecycle management.' }, 403);
    const templates = [
      { id: 'lifecycle-onboarding', name: 'New employee onboarding', type: 'ONBOARDING', description: 'Standard joining workflow', isActive: true, definition: { stages: [{ key: 'FIRST_DAY', title: 'First day', sortOrder: 1, tasks: [{ title: 'Complete employee profile', kind: 'FORM', priority: 'MEDIUM', required: true, dueDays: 1 }] }] } },
      { id: 'lifecycle-offboarding', name: 'Employee offboarding', type: 'OFFBOARDING', description: 'Standard exit workflow', isActive: true, definition: { stages: [{ key: 'EXIT_CHECKLIST', title: 'Exit checklist', sortOrder: 1, tasks: [{ title: 'Return company assets', kind: 'CHECKLIST', priority: 'HIGH', required: true, dueDays: 0 }] }] } },
    ];
    {
      const makeCase = (id: string, employeeIndex: number, type: string, status: string, effectiveDate: string, progress: number, taskStatuses: string[]) => {
        const employee = employees[employeeIndex]!;
        const tasks = taskStatuses.map((taskStatus, index) => ({ id: `${id}-task-${index + 1}`, title: (type === 'ONBOARDING' ? ['Complete employee profile', 'Collect identity documents', 'Set up laptop and access'] : ['Return company assets', 'Complete exit interview', 'Revoke system access'])[index]!, description: 'Complete this step with the assigned People Operations owner.', kind: 'CHECKLIST', status: taskStatus, priority: index === 0 ? 'HIGH' : 'MEDIUM', required: true, dueAt: effectiveDate, assignedToId: index === 0 && taskStatus !== 'COMPLETED' ? employee.user.id : employees[13]!.user.id, assignedTo: index === 0 && taskStatus !== 'COMPLETED' ? { id: employee.user.id, firstName: employee.firstName, lastName: employee.lastName } : { id: employees[13]!.user.id, firstName: employees[13]!.firstName, lastName: employees[13]!.lastName }, comments: [], attachments: [] }));
        const completed = tasks.filter((task) => task.status === 'COMPLETED').length;
        return { id, type, status, title: `${type === 'ONBOARDING' ? 'Onboarding' : 'Offboarding'} · ${employee.name}`, reason: type === 'OFFBOARDING' ? 'Role transition' : null, separationType: type === 'OFFBOARDING' ? 'RESIGNATION' : null, effectiveDate, lastWorkingDate: type === 'OFFBOARDING' ? effectiveDate : null, progress: tasks.length ? Math.round(completed / tasks.length * 100) : progress, managerApproverId: employees[1]!.user.id, employeeProfile: { id: employee.id, employeeId: employee.employeeId, userId: employee.user.id, employmentStatus: employee.employmentStatus, department: employee.department, designation: employee.designation, user: employee.user }, approvals: [{ id: `${id}-approval`, step: 'HR_REVIEW', status: status === 'PENDING_APPROVAL' ? 'PENDING' : 'APPROVED', assignedToId: employees[13]!.user.id, assignedTo: { id: employees[13]!.user.id, firstName: employees[13]!.firstName, lastName: employees[13]!.lastName } }], stages: [{ id: `${id}-stage`, key: type === 'ONBOARDING' ? 'FIRST_WEEK' : 'EXIT_CHECKLIST', title: type === 'ONBOARDING' ? 'Joining checklist' : 'Exit checklist', sortOrder: 1, status: status === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS', tasks }], events: [{ id: `${id}-event`, action: 'case.created', message: 'Workflow case opened by People Operations.', createdAt: `${effectiveDate}T09:00:00.000Z`, actor: { firstName: employees[13]!.firstName, lastName: employees[13]!.lastName } }] };
      };
      const fixtures = [makeCase('lifecycle-case-1', 6, 'ONBOARDING', 'IN_PROGRESS', '2026-12-02', 0, ['COMPLETED', 'COMPLETED', 'TODO']), makeCase('lifecycle-case-2', 10, 'ONBOARDING', 'PENDING_APPROVAL', '2026-12-10', 0, ['COMPLETED', 'TODO', 'TODO']), makeCase('lifecycle-case-3', 12, 'ONBOARDING', 'COMPLETED', '2026-11-18', 0, ['COMPLETED', 'COMPLETED', 'COMPLETED']), makeCase('lifecycle-case-4', 8, 'OFFBOARDING', 'IN_PROGRESS', '2027-01-15', 0, ['COMPLETED', 'TODO', 'TODO']), makeCase('lifecycle-case-5', 5, 'OFFBOARDING', 'NOT_STARTED', '2027-02-01', 0, ['TODO', 'TODO', 'TODO']), makeCase('lifecycle-case-6', 0, 'ONBOARDING', 'COMPLETED', '2020-01-15', 100, ['COMPLETED', 'COMPLETED', 'COMPLETED'])] as unknown as MockRecord[];
      const existing = lists['lifecycle-cases'] ?? [];
      const fixtureIds = new Set(fixtures.map((item) => item.id));
      lists['lifecycle-cases'] = [...fixtures.map((item) => ({ ...item, ...(existing.find((saved) => saved.id === item.id) ?? {}) })), ...existing.filter((item) => !fixtureIds.has(item.id))];
    }
    const cases = lists['lifecycle-cases'] ?? [];
    if (path.startsWith('/lifecycle/templates')) return json(clone(templates));
    if (path.startsWith('/lifecycle/employees/options')) return json(employees.map((employee) => ({ id: employee.id, employeeId: employee.employeeId, hireDate: employee.hireDate, department: employee.department, designation: employee.designation, user: employee.user })));
    if (path.startsWith('/lifecycle/dashboard')) {
      const recentCases = [...cases].sort((a, b) => String(b.effectiveDate).localeCompare(String(a.effectiveDate))).slice(0, 5);
      return json({ total: cases.length, pendingApproval: cases.filter((item) => item.status === 'PENDING_APPROVAL').length, inProgress: cases.filter((item) => item.status === 'IN_PROGRESS').length, completed: cases.filter((item) => item.status === 'COMPLETED').length, overdueTasks: cases.flatMap((item) => (item.stages as Array<{ tasks: Array<{ dueAt?: string; status: string }> }>).flatMap((stage) => stage.tasks)).filter((task) => task.dueAt && task.dueAt < new Date().toISOString().slice(0, 10) && !['COMPLETED', 'NOT_APPLICABLE'].includes(task.status)).length, recentCases: clone(recentCases) });
    }
    if (path === '/lifecycle/me') { const self = demoEmployeeRecord() ?? employees[0]!; return json(clone(cases.filter((item) => (item.employeeProfile as { id?: string }).id === self.id))); }
    if (path.startsWith('/lifecycle/cases')) {
      const caseId = path.split('/').filter(Boolean)[2];
      if (method === 'GET' && caseId) { const item = cases.find((row) => row.id === caseId); return item ? json(clone(item)) : json({ message: 'Lifecycle case not found.' }, 404); }
      if (method === 'GET') { const query = new URL(path, 'https://prototype.invalid').searchParams; const filtered = cases.filter((item) => (!query.has('type') || query.get('type') === 'ALL' || item.type === query.get('type')) && (!query.has('status') || query.get('status') === 'ALL' || item.status === query.get('status')) && (!query.has('search') || JSON.stringify(item.employeeProfile).toLowerCase().includes(query.get('search')!.toLowerCase()))); return json({ items: clone(filtered), data: clone(filtered), total: filtered.length, meta: { page: 1, pageSize: filtered.length, total: filtered.length, totalPages: 1 } }); }
    }
    if (method === 'POST' && (path.endsWith('/onboarding') || path.endsWith('/offboarding'))) {
      const employee = employees.find((item) => item.id === body.employeeProfileId) ?? employees[6]!;
      const caseId = `lifecycle-case-${Date.now()}`;
      const created = { id: caseId, type: path.endsWith('/onboarding') ? 'ONBOARDING' : 'OFFBOARDING', status: 'NOT_STARTED', title: `${path.endsWith('/onboarding') ? 'Onboarding' : 'Offboarding'} · ${employee.name}`, effectiveDate: String(body.effectiveDate ?? new Date().toISOString().slice(0, 10)), progress: 0, employeeProfile: { id: employee.id, employeeId: employee.employeeId, userId: employee.user.id, employmentStatus: employee.employmentStatus, department: employee.department, designation: employee.designation, user: employee.user }, approvals: [], stages: [], events: [] } as MockRecord;
      cases.unshift(created); return json(clone(created), 201);
    }
    return json({ success: true, items: [] });
  }
  if (path === '/recruitment/dashboard') return json({ jobs: { total: (lists['job-openings'] ?? []).length, active: (lists['job-openings'] ?? []).filter((job) => ['ACTIVE', 'OPEN', 'PUBLISHED'].includes(String(job.status))).length }, candidates: { total: (lists.candidates ?? []).length }, applications: { total: (lists.applications ?? []).length, pending: (lists.applications ?? []).filter((app) => !['HIRED', 'REJECTED'].includes(String(app.status ?? app.stage))).length }, interviews: { total: (lists.interviews ?? []).length, upcoming: 2 }, offers: { pending: (lists.offers ?? []).length } });
  if (path === '/documents/types/manage' || path === '/documents/types/manage/') {
    const types = (lists['document-types'] ??= [
      { id: 'doc-type-contract', key: 'EMPLOYMENT_CONTRACT', name: 'Employment Contract', category: 'EMPLOYMENT', description: 'Signed employment agreement', isActive: true, isSensitive: false, employeeCanUpload: true, requiresExpiry: false },
      { id: 'doc-type-pan', key: 'PAN_CARD', name: 'PAN Card', category: 'PERSONAL', description: 'Tax identity record', isActive: true, isSensitive: true, employeeCanUpload: true, requiresExpiry: false },
      { id: 'doc-type-address', key: 'ADDRESS_PROOF', name: 'Address Proof', category: 'PERSONAL', description: 'Address verification record', isActive: true, isSensitive: true, employeeCanUpload: true, requiresExpiry: true },
      { id: 'doc-type-bank', key: 'BANK_DETAILS', name: 'Bank Details', category: 'BANKING_PAYROLL', description: 'Payroll bank account proof', isActive: true, isSensitive: true, employeeCanUpload: true, requiresExpiry: false },
    ]);
    return json(clone(types));
  }
  if (path === '/documents/requirements' || path === '/documents/requirements/') {
    const requirements = (lists['document-requirements'] ??= (lists['document-types'] ?? []).map((type) => ({ id: 'requirement-' + type.id, documentTypeId: type.id, departmentId: null, departmentName: null, designationId: null, designationName: null, employmentType: null, onboardingStage: null, isRequired: true, documentName: type.name, category: type.category })));
    if (method === 'GET') return json(clone(requirements));
    if (method === 'POST') { const type = (lists['document-types'] ?? []).find((row) => row.id === body.documentTypeId); if (!type) return json({ message: 'Choose an existing document type.' }, 400); const created = { id: 'requirement-' + Date.now(), documentName: type.name, category: type.category, ...body }; requirements.unshift(created); saveLists(); return json(clone(created), 201); }
  }
  if (path === '/documents/types' && method === 'POST') { const types = (lists['document-types'] ??= []); const name = String(body.name ?? '').trim(); if (!name) return json({ message: 'Document name is required.' }, 400); const created = { id: 'doc-type-' + Date.now(), key: name.toUpperCase().replace(/[^A-Z0-9]+/g, '_'), category: 'OTHER', isActive: true, isSensitive: false, employeeCanUpload: true, requiresExpiry: false, ...body, name }; types.unshift(created); saveLists(); return json(clone(created), 201); }
  if (path.startsWith('/documents/types/') && method === 'PATCH') { const id = path.split('/').filter(Boolean).at(-1); const type = (lists['document-types'] ?? []).find((row) => row.id === id); if (!type) return json({ message: 'Document type not found.' }, 404); Object.assign(type, body); saveLists(); return json(clone(type)); }
  if (path === '/documents/reports' || path === '/documents/reports/') { const rows = employees.map((employee, index) => ({ employee: { id: employee.id, employeeId: employee.employeeId, firstName: employee.firstName, lastName: employee.lastName, name: employee.name, email: employee.email, department: employee.department.name, designation: employee.designation.name }, hasRequirements: true, overallPercent: index % 5 === 0 ? 75 : 100, missingMandatoryCount: index % 5 === 0 ? 1 : 0, pendingVerificationCount: index % 6 === 0 ? 1 : 0, rejectedCount: index % 17 === 0 ? 1 : 0 })); const groups = (key: 'department' | 'designation') => [...new Set(employees.map((e) => e[key].name))].map((group) => { const matches = rows.filter((r) => r.employee[key] === group); return { group, employees: matches.length, averageCompletion: Math.round(matches.reduce((sum, r) => sum + r.overallPercent, 0) / Math.max(1, matches.length)), incomplete: matches.filter((r) => r.missingMandatoryCount > 0).length }; }); return json({ totalEmployees: rows.length, fullyCompletedProfiles: rows.filter((r) => r.overallPercent === 100).length, incompleteProfiles: rows.filter((r) => r.overallPercent < 100).length, pendingVerification: rows.reduce((n, r) => n + r.pendingVerificationCount, 0), rejectedDocuments: rows.reduce((n, r) => n + r.rejectedCount, 0), missingMandatoryDocuments: rows.reduce((n, r) => n + r.missingMandatoryCount, 0), truncated: false, departmentWise: groups('department'), designationWise: groups('designation'), employees: rows }); }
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
    if (path === '/training/management/options') return json({ departments, employees: employees.map(({ id, employeeId, firstName, lastName, employmentStatus }) => ({ id, employeeId, firstName, lastName, employmentStatus })) });
    const assignMatch = path.match(/^\/training\/programs\/([^/]+)\/assign$/);
    if (assignMatch && method === 'POST') {
      if (!canDemo('training.manage')) return json({ message: 'Your role cannot assign training.' }, 403);
      const program = programs.find((item) => item.id === assignMatch[1]);
      if (!program) return json({ message: 'Training program not found.' }, 404);
      const selected = Array.isArray(body.employeeProfileIds) ? body.employeeProfileIds.map(String) : [];
      const targets = employees.filter((employee) => employee.employmentStatus === 'ACTIVE' && (selected.includes(employee.id) || (body.departmentId && employee.department.id === body.departmentId)));
      const enrollments = (lists['training-enrollments'] ??= []);
      const created = targets.filter((employee) => !enrollments.some((item) => item.programId === program.id && item.employeeProfileId === employee.id)).map((employee) => ({ id: `training-enrollment-${program.id}-${employee.id}`, programId: program.id, employeeProfileId: employee.id, employeeId: employee.employeeId, firstName: employee.firstName, lastName: employee.lastName, status: 'ASSIGNED', assignedAt: new Date().toISOString() }));
      enrollments.push(...created);
      program.assignedCount = Number(program.assignedCount ?? 0) + created.length;
      return json({ success: true, newEnrollments: created.length, enrollments: clone(created) });
    }
    return json({ success: true, newEnrollments: 0 });
  }
  if (path.startsWith('/vendors')) {
    const rows: MockRecord[] = lists.vendors ?? (lists.vendors = []);
    rows.forEach((vendor, index) => Object.assign(vendor, { vendorName: vendor.vendorName ?? vendor.name, contactPerson: vendor.contactPerson ?? vendor.contactName, email: vendor.email ?? `vendor${index + 1}@example.in`, phone: vendor.phone ?? '+91 98765 43210', address: vendor.address ?? vendor.city ?? 'Bengaluru, India', paymentTerms: vendor.paymentTerms ?? 'Net 30', description: vendor.description ?? null, rating: vendor.rating ?? null, notes: vendor.notes ?? '', createdAt: vendor.createdAt ?? `2026-11-${String((index % 25) + 1).padStart(2, '0')}T09:00:00.000Z`, purchases: vendor.purchases ?? [] }));
    const vendorId = path.split('/').filter(Boolean)[1];
    const vendor = rows.find((item) => item.id === vendorId);
    if (path === '/vendors' && method === 'POST') {
      if (!canDemo('vendors.manage')) return json({ message: 'Your role cannot manage vendors.' }, 403);
      const vendorName = String(body.vendorName ?? '').trim(); const category = String(body.category ?? '').trim(); const contactPerson = String(body.contactPerson ?? '').trim();
      const email = String(body.email ?? '').trim();
      if (vendorName.length < 2 || !category || !contactPerson || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return json({ message: 'Enter a vendor name, category, contact person, and a valid email address when provided.' }, 400);
      const created = { id: `vendor-${Date.now()}`, vendorName, name: vendorName, category, contactPerson, email: email || null, phone: body.phone || null, address: body.address || null, paymentTerms: body.paymentTerms || null, status: 'ACTIVE', rating: null, notes: '', description: null, purchases: [], createdAt: new Date().toISOString() };
      rows.unshift(created); return json(clone(created), 201);
    }
    if (path === '/vendors/purchases' && method === 'POST') {
      const target = rows.find((item) => item.id === body.vendorId);
      const title = String(body.title ?? body.description ?? '').trim(); const amount = Number(body.amount ?? body.totalPrice);
      if (!target) return json({ message: 'Choose an existing vendor.' }, 404);
      if (!title || !String(body.purchaseDate ?? '') || !Number.isFinite(amount) || amount <= 0) return json({ message: 'Enter a purchase title, date, and positive amount.' }, 400);
      const purchases = Array.isArray(target.purchases) ? target.purchases as MockRecord[] : [];
      const purchase = { id: `purchase-${Date.now()}`, title, description: title, purchaseDate: String(body.purchaseDate), amount, totalAmount: amount, quantity: 1, unitPrice: amount, referenceNumber: body.referenceNumber ?? body.subdescription ?? null, status: body.paymentStatus ?? body.status ?? 'Unpaid', paymentStatus: body.paymentStatus ?? body.status ?? 'Unpaid', paymentMethod: body.paymentMethod ?? '', paymentDetails: body.paymentDetails ?? '', notes: body.notes ?? body.dueDate ?? null };
      purchases.unshift(purchase); target.purchases = purchases; target.purchaseCount = purchases.length; target.totalSpend = String(purchases.reduce((sum, item) => sum + Number(item.amount ?? item.totalAmount ?? 0), 0)); target.lastPurchaseDate = purchase.purchaseDate; target.firstPurchaseDate = purchases.at(-1)?.purchaseDate ?? purchase.purchaseDate;
      return json(clone(purchase), 201);
    }
    if (vendor && path.endsWith('/status') && method === 'PATCH') { if (!canDemo('vendors.manage')) return json({ message: 'Your role cannot manage vendors.' }, 403); vendor.status = body.status; return json(clone(vendor)); }
    if (vendor && method === 'PATCH') { if (!canDemo('vendors.manage')) return json({ message: 'Your role cannot manage vendors.' }, 403); Object.assign(vendor, body); return json(clone(vendor)); }
    if (vendor && method === 'DELETE') { if (!canDemo('vendors.manage')) return json({ message: 'Your role cannot manage vendors.' }, 403); rows.splice(rows.indexOf(vendor), 1); return json({ success: true }); }
    if (path === '/vendors/stats' || path.startsWith('/vendors/stats?')) {
      const categories = [...new Set(rows.map((vendor) => String(vendor.category)))].map((category) => ({ category, count: rows.filter((vendor) => vendor.category === category).length }));
      return json({ total: rows.length, active: rows.filter((vendor) => vendor.status === 'ACTIVE').length, inactive: rows.filter((vendor) => vendor.status === 'INACTIVE').length, pending: rows.filter((vendor) => vendor.status === 'PENDING' || vendor.status === 'REVIEW').length, onHold: rows.filter((vendor) => vendor.status === 'ON_HOLD').length, categories });
    }
    if (vendorId && path.split('/').filter(Boolean).length === 2) return vendor ? json(clone({ ...vendor, purchaseCount: (vendor.purchases as unknown[] | undefined)?.length ?? 0, totalSpend: String((vendor.purchases as Array<{ amount?: number }> | undefined)?.reduce((sum, item) => sum + Number(item.amount ?? 0), 0) ?? 0) })) : json({ message: 'Vendor not found.' }, 404);
    const query = new URL(path, 'https://prototype.invalid').searchParams; const term = (query.get('search') ?? '').toLowerCase();
    let filtered = rows.filter((item) => (!term || `${item.vendorName} ${item.contactPerson} ${item.email} ${item.category}`.toLowerCase().includes(term)) && (!query.has('status') || item.status === query.get('status')) && (!query.has('category') || item.category === query.get('category')));
    const total = filtered.length; const page = Math.max(1, Number(query.get('page') ?? 1)); const limit = Math.max(1, Number(query.get('limit') ?? 5)); filtered = filtered.slice((page - 1) * limit, page * limit);
    return json({ items: clone(filtered), total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });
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
    if (path.startsWith('/leave/applications/') && !path.startsWith('/leave/applications/mine')) {
      const parts = path.split('/').filter(Boolean);
      const record = (lists['leave-requests'] ?? []).find((item) => item.id === parts[2]);
      if (!record) return json({ message: 'Leave application not found.' }, 404);
      if (parts[3] === 'approve' || parts[3] === 'reject') {
        if (!canDemo('leave.approve')) return json({ message: 'Your role cannot review leave applications.' }, 403);
        const status = parts[3] === 'approve' ? 'APPROVED' : 'REJECTED';
        Object.assign(record, { status, reviewedAt: new Date().toISOString(), reviewComment: body.comment ?? body.reason ?? null });
        return json(clone(record));
      }
      if (parts[3] === 'cancel') {
        if (self && (record.employeeProfile as { id?: string }).id !== self.id) return json({ message: 'You can only cancel your own leave.' }, 403);
        Object.assign(record, { status: 'CANCELLED', cancelledAt: new Date().toISOString(), cancellationReason: body.reason ?? null });
        return json(clone(record));
      }
      return json(clone(record));
    }
    if (path === '/leave/applications' && method === 'POST') {
      const employee = self ?? employees.find((item) => item.id === body.employeeProfileId) ?? employees[0]!;
      const leaveType = (lists['leave-types'] ?? []).find((item) => item.id === body.leaveTypeId);
      if (!leaveType) return json({ message: 'Choose a valid leave type.' }, 400);
      const created = { id: `leave-${Date.now()}`, employeeProfile: employee, employee, leaveType: { id: leaveType.id, name: leaveType.name, code: String(leaveType.name).slice(0, 3).toUpperCase(), paid: true }, type: leaveType.name, days: Number(body.daysRequested ?? 1), daysRequested: Number(body.daysRequested ?? 1), startDate: String(body.startDate ?? ''), endDate: String(body.endDate ?? body.startDate ?? ''), status: 'PENDING', reason: String(body.reason ?? ''), createdAt: new Date().toISOString() };
      (lists['leave-requests'] ?? (lists['leave-requests'] = [])).unshift(created);
      return json(clone(created), 201);
    }
    if (path.startsWith('/leave/applications')) { const rows = (lists['leave-requests'] ?? []).map((item) => { const employeeProfile = item.employeeProfile as { id: string; employeeId?: string; user?: { firstName: string; lastName: string; email: string }; department?: { id: string; name: string } }; const leaveType = item.leaveType as { id?: string; name?: string } | undefined; return { organizationId: prototypeOrganization.id, employeeProfileId: employeeProfile.id, leaveTypeId: leaveType?.id ?? 'lt-1', halfDayPeriod: 'NONE', daysRequested: item.days, submittedAt: item.createdAt ?? new Date().toISOString(), leaveType: { id: leaveType?.id ?? 'lt-1', code: 'CL', name: leaveType?.name ?? String(item.type ?? 'Leave'), paid: true }, ...item }; }); const visible = self ? rows.filter((item) => item.employeeProfileId === self.id) : rows; return json({ data: visible, meta: { page: 1, pageSize: 20, total: visible.length, totalPages: 1 } }); }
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
  if (path.startsWith('/reports/overview')) {
    const departmentRows = departments.map((department, index) => ({ departmentId: department.id, name: department.name, count: employees.filter((employee) => employee.department.id === department.id).length || (index < 2 ? 1 : 0) }));
    return json({
      sections: {
        workforce: { total: employees.length, active: employees.length, byDepartment: departmentRows, byEmploymentType: [{ type: 'FULL_TIME', count: employees.length }], joinersByMonth: [{ month: '2026-01', count: 2 }, { month: '2026-02', count: 3 }, { month: '2026-03', count: 1 }] },
        attendance: { attendancePercent: 87, totalRecords: attendance.length, byStatus: [{ status: 'PRESENT', count: 22 }, { status: 'LATE', count: 5 }, { status: 'ABSENT', count: 3 }], trend: Array.from({ length: 6 }, (_, index) => ({ month: `2026-${String(index + 7).padStart(2, '0')}`, count: 18 + index })) },
        leave: { total: leaveRequests.length, byStatus: [{ status: 'PENDING', count: 2 }, { status: 'APPROVED', count: 5 }, { status: 'REJECTED', count: 1 }], byType: [{ type: 'Casual Leave', count: 4 }, { type: 'Earned Leave', count: 3 }, { type: 'Sick Leave', count: 1 }] },
        payroll: { totals: { processedRecords: employees.length }, byStatus: [{ status: 'READY', count: employees.length }] },
        recruitment: { openJobs: 2, openPositions: 3, applicants: candidates.length, interviews: 2, applicationsByStage: [{ stage: 'Applied', count: 12 }, { stage: 'Screening', count: 6 }, { stage: 'Interview', count: 3 }, { stage: 'Offer', count: 1 }] },
        documents: { completion: { percent: 92, pending: 5, missing: 6, rejected: 2 } },
        projects: { projects: 4, tasks: 18, completedTasks: 11, overdueTasks: 2, byTaskStatus: [{ status: 'COMPLETED', count: 11 }, { status: 'IN_PROGRESS', count: 5 }, { status: 'TODO', count: 2 }] },
        vendors: { total: 6, byStatus: [{ status: 'ACTIVE', count: 5 }, { status: 'PENDING', count: 1 }], byCategory: [{ category: 'Technology', count: 3 }, { category: 'Facilities', count: 3 }] },
        assets: { total: demoAssets.length, byStatus: [{ status: 'AVAILABLE', count: 7 }, { status: 'ASSIGNED', count: 12 }], byCategory: [{ category: 'Laptop', count: 10 }, { category: 'Access card', count: 9 }] },
        helpdesk: { total: 8, byStatus: [{ status: 'OPEN', count: 3 }, { status: 'RESOLVED', count: 5 }], averageResolutionHours: 7.4 },
        training: { programs: 4, activePrograms: 3, totalEnrollments: 24, completionRate: 79 },
        onboarding: { total: 5, completed: 3, inProgress: 2, pendingTasks: 4 },
      },
      employeeDistribution: departmentRows.map((row) => ({ name: row.name, count: row.count })),
      organizationGrowth: [{ month: '2026-01', count: 25 }, { month: '2026-03', count: 27 }, { month: '2026-06', count: 30 }],
    });
  }
  if (path.startsWith('/reports/filter-options')) {
    const query = new URL(path, 'https://prototype.invalid').searchParams;
    const departmentId = query.get('departmentId');
    const scopedEmployees = employees.filter((employee) => !departmentId || employee.department.id === departmentId);
    return json({ departments, designations: [...new Map(scopedEmployees.map((employee) => [employee.designation.id, employee.designation])).values()], years: [2024, 2025, 2026] });
  }
  if (path.startsWith('/reports/export')) {
    const query = new URL(path, 'https://prototype.invalid').searchParams;
    if ((query.get('format') ?? 'csv') !== 'csv') return json({ message: 'CSV export is available in this static prototype.' }, 400);
    const section = query.get('section') ?? 'overview';
    const departmentId = query.get('departmentId');
    const designationId = query.get('designationId');
    const status = query.get('status');
    const rows = employees.filter((employee) => (!departmentId || employee.department.id === departmentId)
      && (!designationId || employee.designation.id === designationId)
      && (!status || status === 'ALL' || employee.employmentStatus === status));
    const quote = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const csv = [
      ['Employee ID', 'Name', 'Department', 'Designation', 'Status', 'Hire Date'],
      ...rows.map((employee) => [employee.employeeId, employee.name, employee.department.name, employee.designation.name, employee.employmentStatus, employee.hireDate]),
    ].map((row) => row.map(quote).join(',')).join('\r\n');
    return new Response(csv, { status: 200, headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${section}-report.csv"` } });
  }
  if (path.startsWith('/reports/personal')) {
    const self = demoEmployeeRecord() ?? employees[0]!;
    const ownAttendance = attendance.filter((record) => record.employeeProfile.id === self.id);
    const ownLeaves = leaveRequests.filter((request) => request.employeeProfile.id === self.id);
    const ownPayroll = (lists['payroll-records'] ?? []).filter((record) => (record as { employeeProfile?: { id?: string } }).employeeProfile?.id === self.id);
    return json({ attendance: { total: ownAttendance.length, present: ownAttendance.filter((record) => record.status === 'PRESENT').length, absent: 0, late: ownAttendance.filter((record) => record.status === 'LATE').length, percent: 100, history: ownAttendance.map((record) => ({ ...record, actualWorkMinutes: null })) }, leave: { byStatus: [], requests: ownLeaves, balances: [{ type: 'Earned Leave', availableDays: 12, usedDays: 6 }, { type: 'Casual Leave', availableDays: 8, usedDays: 4 }, { type: 'Sick Leave', availableDays: 10, usedDays: 0 }] }, payroll: ownPayroll.map((record) => ({ currency: 'INR', grossEarnings: (record as { grossPay?: number }).grossPay ?? 0, netPay: (record as { netPay?: number }).netPay ?? 0, period: { startDate: '2026-12-01', endDate: '2026-12-31' } })) });
  }
  if (path.startsWith('/reports/workforce')) { const query = new URL(path, 'https://prototype.invalid').searchParams; const self = demoEmployeeRecord(); const rows = (self ? [self] : employees).filter((employee) => (!query.has('departmentId') || employee.department.id === query.get('departmentId')) && (!query.has('designationId') || employee.designation.id === query.get('designationId')) && (!query.has('status') || query.get('status') === 'ALL' || employee.employmentStatus === query.get('status'))); const byDepartment = [...new Map(rows.map((employee) => [employee.department.id, employee.department])).values()].map((department) => ({ departmentId: department.id, name: department.name, count: rows.filter((employee) => employee.department.id === department.id).length })); return json({ total: rows.length, active: rows.filter((employee) => employee.employmentStatus === 'ACTIVE').length, inactive: rows.filter((employee) => employee.employmentStatus !== 'ACTIVE').length, joiners: self ? 0 : rows.filter((employee) => employee.hireDate >= (query.get('from') ?? '0000-01-01') && employee.hireDate <= (query.get('to') ?? '9999-12-31')).length, recentJoiners: rows.slice(0, 4).map((employee) => ({ employeeId: employee.employeeId, hireDate: employee.hireDate, user: employee.user, department: employee.department, designation: employee.designation })), byStatus: [{ status: 'ACTIVE', count: rows.filter((employee) => employee.employmentStatus === 'ACTIVE').length }], byDepartment, byEmploymentType: [{ type: 'FULL_TIME', count: rows.length }], joinersByMonth: [{ month: query.get('to')?.slice(0, 7) ?? '2026-12', count: rows.filter((employee) => employee.hireDate >= (query.get('from') ?? '0000-01-01') && employee.hireDate <= (query.get('to') ?? '9999-12-31')).length }] }); }
  if (path.startsWith('/reports/leave')) { const self = demoEmployeeRecord(); const requests = self ? leaveRequests.filter((request) => request.employeeProfile.id === self.id) : leaveRequests; return json({ total: requests.length, onLeaveToday: self ? 0 : 1, byStatus: [{ status: 'PENDING', count: requests.filter((request) => request.status === 'PENDING').length }, { status: 'APPROVED', count: requests.filter((request) => request.status === 'APPROVED').length }], byType: [{ type: 'Casual Leave', count: 1 }, { type: 'Earned Leave', count: 1 }, { type: 'Sick Leave', count: 1 }], recentApplications: requests.map((request) => ({ status: request.status, startDate: request.startDate, endDate: request.endDate, daysRequested: request.days, createdAt: new Date().toISOString(), leaveType: request.leaveType, employeeProfile: request.employeeProfile })) }); }
  if (path.startsWith('/reports/recruitment')) return json({ openJobs: 2, openPositions: 3, applicants: candidates.length, interviews: 2 });
  if (path.startsWith('/reports/documents')) return json({ completion: { pending: 4, missing: 2, rejected: 1 } });
  if (path.startsWith('/reports/payroll')) return json({ totals: { processedRecords: employees.length }, byStatus: [{ status: 'READY', count: employees.length }] });
  if (path.startsWith('/reports/vendors')) return json({ purchases: { count: 6, totalAmount: 485000 }, note: 'Sample vendor totals' });
  if (path.startsWith('/reports/projects')) { const taskRows = lists.tasks ?? []; const projectRows = lists.projects ?? []; return json({ projects: projectRows.length, tasks: taskRows.length, completedTasks: taskRows.filter((task) => task.status === 'COMPLETED').length, overdueTasks: taskRows.filter((task) => typeof task.dueDate === 'string' && task.dueDate < new Date().toISOString().slice(0, 10) && task.status !== 'COMPLETED').length, byTaskStatus: [...new Set(taskRows.map((task) => String(task.status)))].map((status) => ({ status, count: taskRows.filter((task) => task.status === status).length })), byProjectStatus: [...new Set(projectRows.map((project) => String(project.status)))].map((status) => ({ status, count: projectRows.filter((project) => project.status === status).length })), rows: taskRows }); }
  if (path.startsWith('/reports/assets')) { const rows = lists.assets ?? []; return json({ total: rows.length, byStatus: [...new Set(rows.map((row) => String(row.status)))].map((status) => ({ status, count: rows.filter((row) => row.status === status).length })), byCategory: [...new Set(rows.map((row) => String(row.name)))].map((category) => ({ category, count: rows.filter((row) => row.name === category).length })), rows }); }
  if (path.startsWith('/reports/helpdesk')) return json({ total: 8, byStatus: [{ status: 'OPEN', count: 3 }, { status: 'IN_PROGRESS', count: 2 }, { status: 'RESOLVED', count: 3 }], byPriority: [{ priority: 'HIGH', count: 2 }, { priority: 'MEDIUM', count: 4 }, { priority: 'LOW', count: 2 }], averageResolutionHours: 7.4, rows: [{ id: 'ticket-1', subject: 'Payroll portal access', status: 'OPEN', priority: 'HIGH' }, { id: 'ticket-2', subject: 'Update bank details', status: 'RESOLVED', priority: 'MEDIUM' }] });
  if (path.startsWith('/reports/training')) { const rows = lists.trainings ?? []; return json({ programs: rows.length + 3, activePrograms: rows.filter((row) => row.status === 'PUBLISHED').length + 2, totalEnrollments: 24, completedEnrollments: 19, completionRate: 79, byStatus: [{ status: 'COMPLETED', count: 19 }, { status: 'IN_PROGRESS', count: 5 }], rows }); }
  if (path.startsWith('/reports/onboarding')) return json({ total: 5, completed: 3, inProgress: 2, pendingTasks: 4, byStatus: [{ status: 'COMPLETED', count: 3 }, { status: 'IN_PROGRESS', count: 2 }], rows: [{ id: 'onboarding-1', employee: employees[0], status: 'COMPLETED' }, { id: 'onboarding-2', employee: employees[4], status: 'IN_PROGRESS' }] });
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
  if (path.startsWith('/subscriptions/')) {
    if (!canDemo('subscriptions.view')) return json({ message: 'Your role cannot access subscription management.' }, 403);
    const plan = subscriptionPlans[1];
    const monthlyPrice = plan.prices[0];
    const yearlyPrice = plan.prices[1];
    if (path === '/subscriptions/current') return json({ subscription: { id: 'subscription-1', status: 'ACTIVE', accessRestricted: false, renewalRequired: false, intentionallyPaused: false, startsAt: '2026-01-01T00:00:00.000Z', expiresAt: '2027-01-31T23:59:59.000Z', graceEndsAt: null, plan: { id: plan.id, key: plan.key, name: plan.name, tierRank: plan.tierRank }, scheduledChange: null, price: monthlyPrice, entitlements: plan.entitlements }, usage: { billableUsers: employees.length, employeeCount: employees.length, userLimit: plan.entitlements.maxUsers, employeeLimit: plan.entitlements.maxEmployees, availableSeats: plan.entitlements.maxUsers - employees.length, availableEmployees: plan.entitlements.maxEmployees - employees.length, perUserMonthlyFeeMinor: plan.entitlements.perUserMonthlyFeeMinor, flatMonthlyFeeMinor: monthlyPrice.amountMinor, monthlyTotalMinor: monthlyPrice.amountMinor, billingTotalMinor: monthlyPrice.amountMinor, billingInterval: 'MONTHLY', isWithinLimit: true, isWithinEmployeeLimit: true }, daysRemaining: 44 });
    if (path === '/subscriptions/plans') return json(subscriptionPlans.map((item) => ({ ...item, isActive: true })));
    if (path === '/subscriptions/history' || path === '/subscriptions/payments') return json([]);
    if (path.includes('/checkout')) return json({ message: 'Checkout is unavailable in the static demo. No payment was started.' }, 400);
    if (path === '/subscriptions/downgrade' || path === '/subscriptions/downgrade/cancel') return json({ message: 'Plan scheduling is unavailable in the static demo.' }, 400);
    return json({ message: 'Subscription route not found.' }, 404);
  }
  if (path.includes('/subscription') || path.includes('/products') || path.includes('/plans')) return json({ subscription: { plan: { name: 'Enterprise', key: 'enterprise' }, status: 'ACTIVE', accessRestricted: false, currentPeriodEnd: '2027-01-31' }, plans: lists.plans, items: lists.plans });
  if (path.startsWith('/assets')) {
    const sessionRole = demoSession()?.role;
    const manager = canDemo('assets.manage');
    if (!sessionRole) return json({ message: 'Sign in to view assets.' }, 401);
    if (path.startsWith('/assets/management') && !manager) return json({ message: 'Your role cannot manage organization assets.' }, 403);
    if (sessionRole === 'platform_admin') return json({ message: 'Assets are managed within an organization workspace.' }, 403);
    if (path === '/assets/me' && sessionRole !== 'employee') return json({ message: 'This asset view is for employee accounts.' }, 403);
    if (sessionRole === 'employee' && writeMethods.includes(method) && !path.endsWith('/requests')) return json({ message: 'Employees can only submit asset requests.' }, 403);
    const assets = lists.assets ?? (lists.assets = []);
    const requests = lists['asset-requests'] ?? (lists['asset-requests'] = []);
    const self = demoEmployeeRecord();
    const visible = () => assets.filter((asset) => !self || (asset.employeeProfileId === self.id));
    const parts = path.split('/').filter(Boolean);
    if (method === 'GET' && path === '/assets/management') return json(clone(assets));
    if (method === 'GET' && path === '/assets/management/employees') return json(employees.map((employee) => ({ id: employee.id, employeeId: employee.employeeId, firstName: employee.firstName, lastName: employee.lastName, email: employee.email })));
    if (method === 'GET' && path === '/assets/management/requests') return json(clone(requests));
    if (method === 'GET' && path === '/assets/me') return json({ assets: clone(visible()), requests: clone(requests.filter((request) => request.employeeProfileId === (self?.id ?? employees[0]!.id))) });
    if (method === 'POST' && path === '/assets') { const created = { id: `asset-${Date.now()}`, name: String(body.name ?? 'New asset'), category: String(body.category ?? 'Equipment'), tagNumber: String(body.tagNumber ?? ''), assetTag: String(body.tagNumber ?? ''), serialNumber: body.serialNumber ?? null, condition: String(body.condition ?? 'NEW'), status: 'AVAILABLE', employeeProfileId: null, employeeId: null, firstName: null, lastName: null, department: null, departmentName: null, purchaseDate: new Date().toISOString().slice(0, 10), warrantyExpiry: null, assignedAt: null, assignmentId: null }; assets.unshift(created); return json(clone(created), 201); }
    if (method === 'POST' && path === '/assets/assignments/bulk') { const rows = Array.isArray(body.assignments) ? body.assignments as Array<{ assetId: string; employeeProfileId: string }> : []; let assignedCount = 0; for (const assignment of rows) { const asset = assets.find((row) => row.id === assignment.assetId); const employee = employees.find((row) => row.id === assignment.employeeProfileId); if (asset && employee) { Object.assign(asset, { employeeProfileId: employee.id, employeeId: employee.employeeId, firstName: employee.firstName, lastName: employee.lastName, department: employee.department.name, departmentName: employee.department.name, assignedTo: employee, assignedAt: new Date().toISOString(), assignmentId: `assignment-${Date.now()}`, status: 'ASSIGNED' }); assignedCount++; } } return json({ assignedCount }); }
    if (method === 'POST' && parts.length === 3 && parts[2] === 'assignments') { const asset = assets.find((row) => row.id === parts[1]); const employee = employees.find((row) => row.id === body.employeeProfileId); if (!asset || !employee) return json({ message: 'Choose a valid asset and employee.' }, 404); Object.assign(asset, { employeeProfileId: employee.id, employeeId: employee.employeeId, firstName: employee.firstName, lastName: employee.lastName, department: employee.department.name, departmentName: employee.department.name, assignedTo: employee, assignedAt: new Date().toISOString(), assignmentId: `assignment-${Date.now()}`, status: 'ASSIGNED' }); return json({ id: asset.assignmentId, assetId: asset.id, employeeProfileId: employee.id }, 201); }
    if (method === 'POST' && parts.length === 3 && parts[2] === 'requests') { const asset = visible().find((row) => row.id === parts[1]); if (!asset) return json({ message: 'Asset not found.' }, 404); const created = { id: `asset-request-${Date.now()}`, employeeProfileId: self?.id ?? employees[0]!.id, employeeId: self?.employeeId ?? employees[0]!.employeeId, firstName: self?.firstName ?? employees[0]!.firstName, lastName: self?.lastName ?? employees[0]!.lastName, assetId: asset.id, assetName: asset.name, tagNumber: asset.tagNumber, requestType: body.requestType ?? 'ISSUE', description: body.description ?? '', status: 'PENDING', createdAt: new Date().toISOString() }; requests.unshift(created); return json(clone(created), 201); }
    if (method === 'PATCH' && parts.length === 4 && parts[1] === 'management' && parts[2] === 'requests') { const request = requests.find((row) => row.id === parts[3]); if (!request) return json({ message: 'Asset request not found.' }, 404); Object.assign(request, body); return json(clone(request)); }
    const assetId = parts[1];
    const asset = visible().find((row) => row.id === assetId);
    if (!asset) return json({ message: 'Asset not found.' }, 404);
    if (method === 'GET') return json(clone(asset));
    if (method === 'PATCH') { Object.assign(asset, body); return json(clone(asset)); }
    return json({ message: 'Asset route not found.' }, 404);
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
    add(visibleEmployees, 'employees', (item) => ({ title: `${String(item.firstName ?? '')} ${String(item.lastName ?? '')}`.trim(), description: `${String(item.employeeId ?? '')} · ${String((item.department as { name?: string } | undefined)?.name ?? '')}`, href: self ? '/employee/profile' : `/employees/${item.id}` }));
    add(visibleAttendance as unknown as MockRecord[], 'attendance', (item) => ({ title: `Attendance · ${String((item.employeeProfile as { user?: { firstName?: string; lastName?: string } } | undefined)?.user?.firstName ?? 'Personal')} ${String((item.employeeProfile as { user?: { lastName?: string } } | undefined)?.user?.lastName ?? '')}`, description: `${String(item.date ?? '')} · ${String(item.status ?? '')}`, href: '/attendance', status: String(item.status ?? '') }));
    add(visibleLeaves as unknown as MockRecord[], 'leave', (item) => ({ title: `${String(item.type ?? 'Leave')} request`, description: `${String(item.startDate ?? '')} · ${String(item.status ?? '')}`, href: '/leave', status: String(item.status ?? '') }));
    add(visiblePayroll, 'payroll', (item) => ({ title: `Payslip · ${String(item.period ?? 'December 2026')}`, description: String(item.status ?? 'READY'), href: '/payroll', status: String(item.status ?? '') }));
    if (!self) add(lists.candidates ?? [], 'recruitment', (item) => ({ title: `${String(item.firstName ?? '')} ${String(item.lastName ?? '')}`, description: String(item.currentTitle ?? 'Candidate'), href: '/recruitment/candidates', status: String(item.stage ?? '') }));
    add(visibleProjects, 'projects', (item) => ({ title: String(item.name ?? ''), description: String(item.code ?? item.status ?? ''), href: `/projects/${item.id}`, status: String(item.status ?? '') }));
    add(visibleTasks, 'projects', (item) => ({ title: String(item.title ?? ''), description: String((item.project as { name?: string } | undefined)?.name ?? 'Task'), href: '/projects/tasks', status: String(item.status ?? '') }));
    if (!self) add(lists.vendors ?? [], 'vendors', (item) => ({ title: String(item.name ?? ''), description: `${String(item.category ?? '')} · ${String(item.city ?? '')}`, href: '/vendors', status: String(item.status ?? '') }));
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
  if (path === '/account-access' || path === '/account-access/history' || path.startsWith('/account-access/')) {
    const session = demoSession();
    if (!session || !['org_admin', 'hr_manager'].includes(session.role ?? '')) return json({ message: 'Only organization administrators and HR managers can manage account access.' }, 403);
    const defaultAccessRows = employees.map((employee, index) => ({
      userId: employee.user.id, employeeId: employee.employeeId, department: employee.department.name,
      employmentStatus: employee.employmentStatus, accountAccessStatus: index === 19 ? 'BLOCKED' : 'ACTIVE',
      accountStatus: 'ACTIVE', invitationStatus: 'ACCEPTED', invitationDeliveryStatus: 'DELIVERED',
      invitationSentAt: `2026-01-${String((index % 27) + 1).padStart(2, '0')}T09:00:00.000Z`, invitationExpiresAt: null,
      lastLoginAt: index % 7 === 0 ? null : `2026-12-${String((index % 17) + 1).padStart(2, '0')}T08:30:00.000Z`,
      accountCreatedAt: employee.hireDate, blockedAt: index === 19 ? '2026-12-12T10:00:00.000Z' : null,
      blockingReason: index === 19 ? 'Temporary review of an unusual sign-in.' : null,
      blockedBy: index === 19 ? { firstName: 'Ananya', lastName: 'Iyer' } : null,
      role: index === 1 ? { key: 'org_admin', name: 'Organization Admin' } : index === 13 ? { key: 'hr_manager', name: 'HR Manager' } : { key: 'employee', name: 'Employee' },
      user: { firstName: employee.firstName, lastName: employee.lastName, email: employee.email, avatarUrl: employee.user.avatarUrl },
    })) as MockRecord[];
    const accessRows = Array.isArray(lists['account-access']) ? lists['account-access'] as MockRecord[] : (lists['account-access'] = defaultAccessRows);
    const defaultAccessHistory = [{ id: 'access-history-1', action: 'BLOCK', reason: 'Temporary review of an unusual sign-in.', createdAt: '2026-12-12T10:00:00.000Z', actorUser: { firstName: 'Ananya', lastName: 'Iyer' }, targetUser: { firstName: employees[19]!.firstName, lastName: employees[19]!.lastName, email: employees[19]!.email } }];
    const accessHistory = (Array.isArray(lists['account-access-history']) ? lists['account-access-history'] : (lists['account-access-history'] = defaultAccessHistory)) as MockRecord[];
    if (method === 'GET' && path === '/account-access') return json(clone(accessRows));
    if (method === 'GET' && path === '/account-access/history') return json(clone(accessHistory));
    const parts = path.split('/').filter(Boolean);
    const row = accessRows.find((item) => item.userId === parts[1]);
    const action = parts[2];
    if (!row) return json({ message: 'Employee account was not found.' }, 404);
    if (method !== 'POST') return json({ message: 'Unsupported account access action.' }, 405);
    const isHrManager = session.id === employees[13]!.user.id;
    const actor = isHrManager ? { firstName: employees[13]!.firstName, lastName: employees[13]!.lastName } : { firstName: employees[1]!.firstName, lastName: employees[1]!.lastName };
    if (isHrManager && (row.role as { key?: string } | undefined)?.key !== 'employee') return json({ message: 'HR managers can only change employee account access.' }, 403);
    if (action === 'block' || action === 'unblock') {
      row.accountAccessStatus = action === 'block' ? 'BLOCKED' : 'ACTIVE';
      row.blockedAt = action === 'block' ? new Date().toISOString() : null;
      row.blockingReason = action === 'block' ? String(body.reason ?? 'Access temporarily restricted in this demo.') : null;
      row.blockedBy = action === 'block' ? actor : null;
      const accountUser = row.user as { firstName: string; lastName: string; email: string };
      accessHistory.unshift({ id: `access-history-${Date.now()}`, action: action === 'block' ? 'BLOCK' : 'UNBLOCK', reason: row.blockingReason as string | null, createdAt: new Date().toISOString(), actorUser: actor, targetUser: { firstName: accountUser.firstName, lastName: accountUser.lastName, email: accountUser.email } });
      return json({ success: true, message: 'Account access updated in this demo.' });
    }
    if (action === 'invitation' || action === 'password-reset') return json({ status: 'DISABLED', message: 'Email delivery is not configured in this static demo.' });
    if (action === 'deactivate' || action === 'reactivate') {
      row.accountStatus = action === 'deactivate' ? 'DEACTIVATED' : 'ACTIVE';
      return json({ success: true, accountStatus: row.accountStatus });
    }
    return json({ message: 'Unsupported account access action.' }, 404);
  }
  if (path.startsWith('/settings/personal')) {
    type DemoSettingsSession = { id?: string; email?: string; firstName?: string; lastName?: string; avatarUrl?: string | null; role?: string };
    let session: DemoSettingsSession | null = null;
    try { session = JSON.parse(localStorage.getItem('hrm-prototype-user') ?? 'null') as DemoSettingsSession | null; } catch { session = null; }
    if (!session?.id || !session.role || session.role === 'platform_admin') return json({ message: 'Sign in to manage personal settings.' }, 401);
    const securityKey = `hrm-prototype-security-state-${session.id}`;
    const personalKey = `hrm-prototype-personal-settings-${session.id}`;
    const currentEmployee = employees.find((employee) => employee.user.id === session?.id);
    const roleUser = organizationUser(session.role);
    let personal: Record<string, unknown> = {};
    try { personal = JSON.parse(localStorage.getItem(personalKey) ?? '{}') as Record<string, unknown>; if (!personal || Array.isArray(personal) || typeof personal !== 'object') personal = {}; } catch { personal = {}; }
    let security: { lastPasswordChangedAt: string | null; events: Array<{ id: string; action: string; createdAt: string; ipAddress: string | null; userAgent: string | null }>; revokedSessionIds: string[] } = { lastPasswordChangedAt: null, events: [], revokedSessionIds: [] };
    try { security = { ...security, ...JSON.parse(localStorage.getItem(securityKey) ?? '{}') } as typeof security; } catch { /* Use the deterministic demo defaults. */ }
    const sessions = [{ id: 'session-current', isCurrent: true, userAgent: 'This browser · Current device', ipAddress: 'Not recorded', createdAt: new Date().toISOString(), expiresAt: '2027-01-17T00:00:00.000Z' }, { id: 'session-laptop', isCurrent: false, userAgent: 'Chrome · Bengaluru office', ipAddress: 'Not recorded', createdAt: '2026-12-17T08:30:00.000Z', expiresAt: '2027-01-17T08:30:00.000Z' }].filter((session) => session.isCurrent || !security.revokedSessionIds.includes(session.id));
    if (path === '/settings/personal' && ['PATCH', 'PUT'].includes(method)) {
      personal = { ...personal, ...body };
      localStorage.setItem(personalKey, JSON.stringify(personal));
      return json(personal);
    }
    if (path.endsWith('/sessions') && method === 'GET') return json(sessions);
    if (path.includes('/security-activity')) return json({ lastPasswordChangedAt: security.lastPasswordChangedAt, events: clone(security.events) });
    if (path.endsWith('/sessions/revoke-others') && method === 'POST') { const revokedCount = sessions.filter((item) => !item.isCurrent).length; security.revokedSessionIds = [...new Set([...security.revokedSessionIds, ...sessions.filter((item) => !item.isCurrent).map((item) => item.id)])]; localStorage.setItem(securityKey, JSON.stringify(security)); return json({ success: true, revokedCount }); }
    if (path.includes('/sessions/') && method === 'DELETE') { const id = decodeURIComponent(path.split('/').at(-1) ?? ''); if (id !== 'session-current' && sessions.some((item) => item.id === id)) security.revokedSessionIds = [...new Set([...security.revokedSessionIds, id])]; localStorage.setItem(securityKey, JSON.stringify(security)); return json({ success: true, revokedCount: 1 }); }
    if (path.endsWith('/password') && ['PATCH', 'POST'].includes(method)) { security.lastPasswordChangedAt = new Date().toISOString(); security.events.unshift({ id: `security-event-${Date.now()}`, action: 'password.changed', createdAt: security.lastPasswordChangedAt, ipAddress: null, userAgent: 'Current browser' }); security.revokedSessionIds = [...new Set([...security.revokedSessionIds, ...sessions.filter((item) => !item.isCurrent).map((item) => item.id)])]; localStorage.setItem(securityKey, JSON.stringify(security)); return json({ success: true, message: 'Password change recorded in this demo. No password is stored.' }); }
    return json({ ...personal, profilePhoto: session.avatarUrl !== undefined ? session.avatarUrl : personal.profilePhoto ?? roleUser.user.avatarUrl, firstName: personal.firstName ?? session.firstName ?? roleUser.user.firstName, lastName: personal.lastName ?? session.lastName ?? roleUser.user.lastName, email: session.email ?? roleUser.user.email, jobTitle: personal.jobTitle ?? currentEmployee?.designation?.name ?? currentEmployee?.designation ?? '', department: personal.department ?? currentEmployee?.department?.name ?? currentEmployee?.department ?? '', timezone: personal.timezone ?? 'Asia/Kolkata', dateFormat: personal.dateFormat ?? 'DD/MM/YYYY', user: { ...roleUser.user, ...personal, id: session.id, email: session.email ?? roleUser.user.email, firstName: personal.firstName ?? session.firstName ?? roleUser.user.firstName, lastName: personal.lastName ?? session.lastName ?? roleUser.user.lastName, avatarUrl: session.avatarUrl !== undefined ? session.avatarUrl : roleUser.user.avatarUrl } });
  }
  if (path.startsWith('/settings/organization/roles') || path.startsWith('/settings/organization/permissions')) {
    let actor: { id?: string; role?: string; permissions?: string[] } | null = null;
    try { actor = JSON.parse(localStorage.getItem('hrm-prototype-user') ?? 'null') as { id?: string; role?: string; permissions?: string[] } | null; } catch { actor = null; }
    if (!actor?.id || actor.role !== 'org_admin') return json({ message: 'Organization role and permission details are restricted to organization administrators.' }, actor?.id ? 403 : 401);
  }
  if (path.includes('/settings/organization/roles')) return json([{ id: 'role-admin', name: 'Organization Admin', key: 'org_admin', permissionKeys: ['*'], isSystem: true }, { id: 'role-hr', name: 'HR Manager', key: 'hr_manager', permissionKeys: ['employees.read', 'leave.manage'], isSystem: false }]);
  if (path.includes('/settings/organization/permissions')) return json([{ key: 'employees.read', name: 'View employees' }, { key: 'leave.manage', name: 'Manage leave' }]);
  if (path === '/settings/organization' || path === '/settings/organization/') {
    type DemoSettingsActor = { id?: string; role?: string; permissions?: string[] };
    let actor: DemoSettingsActor | null = null;
    try { actor = JSON.parse(localStorage.getItem('hrm-prototype-user') ?? 'null') as DemoSettingsActor | null; } catch { actor = null; }
    if (!actor?.id || !actor.role || actor.role === 'employee' || actor.role === 'platform_admin') return json({ message: 'You do not have access to organization settings.' }, actor?.id ? 403 : 401);
    const isAdmin = actor.role === 'org_admin';
    if (method === 'PATCH' || method === 'PUT') {
      if (!isAdmin && !actor.permissions?.includes('settings.hr.manage')) return json({ message: 'You do not have permission to update organization settings.' }, 403);
      const permitted = isAdmin ? body : Object.fromEntries(Object.entries(body).filter(([key]) => ['workSchedules','shiftManagement','attendancePolicies','leavePolicies','holidayCalendar','payrollConfiguration','recruitmentConfiguration','notificationConfiguration'].includes(key)));
      if (!isAdmin && Object.keys(permitted).length !== Object.keys(body).length) return json({ message: 'Some organization fields require organization administrator access.' }, 403);
      let currentSettings: Record<string, unknown> = {};
      try { currentSettings = JSON.parse(localStorage.getItem('hrm-prototype-organization-settings') ?? '{}') as Record<string, unknown>; if (!currentSettings || Array.isArray(currentSettings) || typeof currentSettings !== 'object') currentSettings = {}; } catch { currentSettings = {}; }
      const saved = { ...currentSettings, ...permitted };
      localStorage.setItem('hrm-prototype-organization-settings', JSON.stringify(saved));
      return json(saved);
    }
    let saved: Record<string, unknown> = {};
    try { saved = JSON.parse(localStorage.getItem('hrm-prototype-organization-settings') ?? '{}') as Record<string, unknown>; if (!saved || Array.isArray(saved) || typeof saved !== 'object') saved = {}; } catch { saved = {}; }
    if (!isAdmin) saved = Object.fromEntries(Object.entries(saved).filter(([key]) => ['workSchedules','shiftManagement','attendancePolicies','leavePolicies','holidayCalendar','payrollConfiguration','recruitmentConfiguration','notificationConfiguration'].includes(key)));
    const logo = localStorage.getItem('hrm-prototype-company-logo');
    return json({ name: prototypeOrganization.name, companyName: prototypeOrganization.name, companyDescription: 'Suryatech Industries Pvt Ltd people operations workspace.', companyEmail: 'people@suryatech.in', slug: prototypeOrganization.slug, timezone: 'Asia/Kolkata', currency: 'INR', dateFormat: 'DD/MM/YYYY', weekStartsOn: 'MONDAY', theme: 'light', settings: {}, departments, ...saved, ...(logo ? { companyLogoRef: `company-logo:${logo}` } : {}) });
  }
  if (path === '/settings/organization/logo') return localStorage.getItem('hrm-prototype-company-logo') ? json({ companyLogoRef: `company-logo:${localStorage.getItem('hrm-prototype-company-logo')}` }) : json({ message: 'No organization logo uploaded.' }, 404);
  if (path.includes('/settings/platform')) return json({ companyName: 'Suryatech Industries Pvt Ltd', timezone: 'Asia/Kolkata', currency: 'INR', features: {} });
  if (path.includes('/recruitment/public-analytics')) return json([{ month: 'Dec', views: 240, applications: 36 }]);
  if (path.includes('/recruitment')) {
    const apps = lists.applications ?? (lists.applications = []);
    const interviewRows = lists.interviews ?? (lists.interviews = []);
    const parts = path.split('/').filter(Boolean);
    if (path === '/recruitment/applications' && method === 'POST') {
      const candidate = (lists.candidates ?? []).find((item) => item.id === body.candidateId);
      const jobOpening = (lists['job-openings'] ?? []).find((item) => item.id === body.jobOpeningId);
      if (!candidate || !jobOpening) return json({ message: 'Choose an existing candidate and job opening.' }, 400);
      const created = { id: `application-${Date.now()}`, candidate, jobOpening, stage: 'APPLIED', status: 'APPLIED', referenceNumber: `STI-APP-${Date.now().toString().slice(-6)}`, source: 'Internal', hasResume: false, stageHistory: [{ id: `stage-${Date.now()}`, fromStage: null, toStage: 'APPLIED', createdAt: new Date().toISOString() }] };
      apps.unshift(created); return json(clone(created), 201);
    }
    if (parts[1] === 'applications' && parts.length === 3 && method === 'PATCH') {
      const application = apps.find((item) => item.id === parts[2]);
      if (!application) return json({ message: 'Application not found.' }, 404);
      const history = Array.isArray(application.stageHistory) ? application.stageHistory as MockRecord[] : [];
      history.push({ id: `stage-${Date.now()}`, fromStage: application.stage, toStage: body.stage, createdAt: new Date().toISOString() });
      Object.assign(application, { stage: body.stage, status: body.stage, stageHistory: history }); return json(clone(application));
    }
    if (parts[1] === 'applications' && parts[2] && parts[3] === 'stage' && method === 'PATCH') {
      const application = apps.find((item) => item.id === parts[2]);
      if (!application) return json({ message: 'Application not found.' }, 404);
      const history = Array.isArray(application.stageHistory) ? application.stageHistory as MockRecord[] : [];
      history.push({ id: `stage-${Date.now()}`, fromStage: application.stage, toStage: body.stage, createdAt: new Date().toISOString() });
      Object.assign(application, { stage: body.stage, status: body.stage, stageHistory: history }); return json(clone(application));
    }
    if (path === '/recruitment/interviews' && method === 'POST') {
      const application = apps.find((item) => item.id === body.applicationId);
      if (!application) return json({ message: 'Choose an existing application.' }, 404);
      const created = { id: `interview-${Date.now()}`, applicationId: application.id, title: String(body.title ?? 'Interview'), scheduledAt: String(body.scheduledAt ?? new Date().toISOString()), status: 'SCHEDULED', mode: body.mode ?? 'video', locationOrLink: body.locationOrLink ?? null, candidate: application.candidate, jobOpening: application.jobOpening, feedbackEntries: [] };
      interviewRows.unshift(created); return json(clone(created), 201);
    }
    if (parts[1] === 'interviews' && parts[2] && parts[3] === 'feedback' && method === 'POST') {
      const interview = interviewRows.find((item) => item.id === parts[2]);
      if (!interview) return json({ message: 'Interview not found.' }, 404);
      const feedback = Array.isArray(interview.feedbackEntries) ? interview.feedbackEntries as MockRecord[] : [];
      const created = { id: `feedback-${Date.now()}`, rating: Number(body.rating), feedback: String(body.feedback ?? '') };
      feedback.push(created); interview.feedbackEntries = feedback; return json(clone(created), 201);
    }
    const key = resourceFor(path);
    const value = key === 'applications' ? apps : lists[key] ?? [];
    return json({ items: clone(value), data: clone(value), candidates: clone(lists.candidates ?? []), applications: clone(apps), interviews: clone(interviewRows), offers: clone(lists.offers ?? []), total: value.length, page: 1, pageSize: 100, meta: { page: 1, pageSize: 100, total: value.length, totalPages: 1 } });
  }
  if (path.includes('/projects')) {
    const route = new URL(path, 'https://prototype.invalid').pathname;
    const key = route.includes('/tasks') ? 'tasks' : resourceFor(route);
    const self = demoEmployeeRecord();
    const role = demoSession()?.role;
    if (!role || role === 'platform_admin' || (role === 'hr_manager' && !canDemo('projects.view') && !canDemo('projects.manage'))) return json({ message: 'Your role cannot access this project workspace.' }, role ? 403 : 401);
    if (route === '/projects/members') return json(employees.map((employee) => ({ user: { id: employee.user.id, firstName: employee.firstName, lastName: employee.lastName, email: employee.email, avatarUrl: employee.user.avatarUrl } })));
    const ownProjects = (lists.projects ?? []).filter((project) => !self || (project as { members?: Array<{ user?: { id?: string } }> }).members?.some((member) => member.user?.id === self.user.id));
    const value = key === 'projects' && self ? ownProjects : lists[key] ?? [];
    if (route === '/projects/stats' || route === '/projects/stats/summary') {
      const visibleProjects = self ? ownProjects : lists.projects ?? [];
      const visibleTasks = self ? (lists.tasks ?? []).filter((task) => (task as { assignees?: Array<{ id?: string }> }).assignees?.some((assignee) => assignee.id === self.id)) : lists.tasks ?? [];
      const completedProjects = visibleProjects.filter((project) => (project as { status?: string }).status === 'COMPLETED');
      const activeProjects = visibleProjects.filter((project) => ['ACTIVE', 'IN_PROGRESS'].includes(String((project as { status?: string }).status)));
      const completedTasks = visibleTasks.filter((task) => (task as { status?: string }).status === 'COMPLETED');
      const dateLimit = new Date().toISOString().slice(0, 10);
      const overdueProjects = visibleProjects.filter((project) => { const due = String((project as { deadline?: string; dueDate?: string }).deadline ?? (project as { dueDate?: string }).dueDate ?? ''); return due && due < dateLimit && !['COMPLETED', 'CANCELLED'].includes(String(project.status)); });
      const overdueTasks = visibleTasks.filter((task) => { const due = String((task as { dueDate?: string }).dueDate ?? ''); return due && due < dateLimit && task.status !== 'COMPLETED'; });
      const projectProgress = visibleProjects.map((project) => { const tasks = visibleTasks.filter((task) => (task as { projectId?: string }).projectId === project.id); const completed = tasks.filter((task) => task.status === 'COMPLETED').length; return { id: String(project.id), name: String(project.name), code: String(project.code ?? ''), status: String(project.status), deadline: (project as { deadline?: string; dueDate?: string }).deadline ?? (project as { dueDate?: string }).dueDate ?? null, totalTasks: tasks.length, completedTasks: completed, progress: tasks.length ? Math.round(completed / tasks.length * 100) : 0 }; });
      return json({ projects: visibleProjects.length, activeProjects: activeProjects.length, completedProjects: completedProjects.length, overdueProjects: overdueProjects.length, totalTasks: visibleTasks.length, completedTasks: completedTasks.length, inProgressTasks: visibleTasks.filter((task) => (task as { status?: string }).status === 'IN_PROGRESS').length, overdueTasks: overdueTasks.length, assignedTasks: visibleTasks.filter((task) => Boolean((task as { assignees?: unknown[] }).assignees?.length)).length, projectProgress, upcomingDeadlines: [], recentActivity: [] });
    }
    const id = route.split('/').filter(Boolean).at(-1);
    if (method === 'GET' && key === 'projects' && id && id !== 'projects') { const item = ownProjects.find((project) => (project as { id?: string }).id === id); if (!item) return json({ message: 'Project not found.' }, 404); const tasks = (lists.tasks ?? []).filter((task) => (task as { projectId?: string }).projectId === id); const completed = tasks.filter((task) => task.status === 'COMPLETED').length; const progress = tasks.length ? Math.round(tasks.reduce((sum, task) => sum + Number((task as { progress?: number }).progress ?? (task.status === 'COMPLETED' ? 100 : task.status === 'IN_PROGRESS' ? 55 : 0)), 0) / tasks.length) : 0; return json({ ...clone(item), deadline: (item as { deadline?: string; dueDate?: string }).deadline ?? (item as { dueDate?: string }).dueDate ?? null, taskCount: tasks.length, completedCount: completed, progress, tasks: clone(tasks), activity: [] }); }
    if (key === 'tasks' && self) {
      const query = new URL(path, 'https://prototype.invalid').searchParams;
      const ownTasks = (lists.tasks ?? []).filter((task) => (task as { assignees?: Array<{ id?: string }> }).assignees?.some((assignee) => assignee.id === self.id));
      const filtered = ownTasks.filter((task) => (!query.has('projectId') || task.projectId === query.get('projectId')) && (!query.has('status') || task.status === query.get('status')) && (!query.has('priority') || task.priority === query.get('priority')) && (!query.has('search') || `${task.title} ${task.description}`.toLowerCase().includes(query.get('search')!.toLowerCase())));
      return json(clone(filtered));
    }
    if (key === 'tasks') { const query = new URL(path, 'https://prototype.invalid').searchParams; const filtered = value.filter((task) => (!query.has('projectId') || task.projectId === query.get('projectId')) && (!query.has('status') || task.status === query.get('status')) && (!query.has('priority') || task.priority === query.get('priority')) && (!query.has('search') || `${task.title} ${task.description}`.toLowerCase().includes(query.get('search')!.toLowerCase()))); return json(clone(filtered)); }
    if (key === 'projects') { const query = new URL(path, 'https://prototype.invalid').searchParams; const filtered = value.filter((project) => (!query.has('status') || project.status === query.get('status') || (query.get('status') === 'ACTIVE' && project.status === 'IN_PROGRESS')) && (!query.has('priority') || project.priority === query.get('priority')) && (!query.has('search') || `${project.name} ${project.code} ${project.description}`.toLowerCase().includes(query.get('search')!.toLowerCase()))); const perPage = Number(query.get('limit') ?? 100); const page = Number(query.get('page') ?? 1); const pageItems = filtered.slice((page - 1) * perPage, page * perPage).map((project) => { const projectTasks = (lists.tasks ?? []).filter((task) => task.projectId === project.id); const completed = projectTasks.filter((task) => task.status === 'COMPLETED').length; const progress = projectTasks.length ? Math.round(projectTasks.reduce((sum, task) => sum + Number((task as { progress?: number }).progress ?? (task.status === 'COMPLETED' ? 100 : task.status === 'IN_PROGRESS' ? 55 : 0)), 0) / projectTasks.length) : 0; return { ...project, startDate: project.startDate ?? '2026-11-01', deadline: project.deadline ?? project.dueDate ?? null, taskCount: projectTasks.length, completedCount: completed, progress }; }); return json({ items: clone(pageItems), projects: clone(pageItems), total: filtered.length }); }
    return json(clone(value));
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
  if (path.includes('/reports')) { const self = demoEmployeeRecord(); const query = new URL(path, 'https://prototype.invalid').searchParams; const rows = (self ? [self] : employees).filter((employee) => (!query.has('departmentId') || employee.department.id === query.get('departmentId')) && (!query.has('designationId') || employee.designation.id === query.get('designationId')) && (!query.has('status') || query.get('status') === 'ALL' || employee.employmentStatus === query.get('status'))); return json({ employees: rows.length, headcount: rows.length, attendance: self ? 100 : rows.length ? 87.5 : 0, departments: [...new Map(rows.map((employee) => [employee.department.id, employee.department])).values()].map((department) => ({ ...department, count: rows.filter((employee) => employee.department.id === department.id).length })), data: rows.map((employee) => self ? { employeeId: employee.employeeId, department: employee.department, employmentStatus: employee.employmentStatus } : employee), dateRange: { from: query.get('from'), to: query.get('to') } }); }
  if (path.includes('/email-management/templates')) return json(lists['email-templates']);
  if (path.includes('/employee/profile') || path.includes('/auth/me')) { const self = demoEmployeeRecord(); return json(self ? { ...self, user: self.user } : organizationUser()); }
  if (path.includes('/employee')) { const self = demoEmployeeRecord(); const records = self ? [self] : employees; return json({ items: records, data: records, meta: { page: 1, pageSize: 20, total: records.length, totalPages: 1 } }); }
  // Platform administration uses local fixtures so the complete prototype
  // remains usable without an API server.
  if (path.startsWith('/platform/')) {
    const now = new Date().toISOString();
    const organization = { id: prototypeOrganization.id, name: prototypeOrganization.name, email: 'people@suryatech.in', slug: prototypeOrganization.slug, status: 'ACTIVE', createdAt: '2024-04-15T09:00:00.000Z', updatedAt: now, _count: { memberships: employees.length, employeeProfiles: employees.length } };
    const plans = subscriptionPlans.map((plan) => ({ ...plan, isActive: true, product: { slug: 'hrm', name: 'Suryatech HRM', isActive: true }, prices: plan.prices.map((price) => ({ ...price, version: 1, isActive: true })) }));
    const enterprisePlan = plans.find((plan) => plan.key === 'enterprise')!;
    const enterpriseMonthly = enterprisePlan.prices.find((price) => price.billingInterval === 'MONTHLY')!;
    const users = [{ id: 'demo-platform-admin', email: 'devika.shah@demo.suryatech.in', firstName: 'Devika', lastName: 'Shah', timeZone: 'Asia/Kolkata', locale: 'en', isActive: true, createdAt: '2024-01-01T09:00:00.000Z', updatedAt: now, platformRole: { id: 'platform-admin-role', key: 'platform_admin', name: 'Platform Admin', scope: 'PLATFORM' } }];
    const parts = path.split('/').filter(Boolean);
    if (path === '/platform/me') return json({ ...users[0], platformPermissions: ['platform.tenants.view', 'platform.tenants.manage', 'platform.plans.manage'] });
    if (path === '/platform/overview') return json({ totalOrganizations: 1, activeOrganizations: 1, suspendedOrganizations: 0, totalUsers: employees.length, totalEmployees: employees.length, activeSubscriptions: 1, trialSubscriptions: 0, expiredSubscriptions: 0, expiringSubscriptions: 0, availablePlans: 1, pendingPayments: 0, successfulPayments: 1, failedPayments: 0, verifiedRevenueMinor: enterpriseMonthly.amountMinor, planDistribution: [{ id: 'plan-1', key: 'enterprise', name: 'Enterprise', count: 1 }], recentOrganizations: [organization], recentSubscriptions: [{ id: 'subscription-1', status: 'ACTIVE', updatedAt: now, organization: { id: organization.id, name: organization.name }, plan: { key: 'enterprise', name: 'Enterprise' }, price: { billingInterval: 'MONTHLY', amountMinor: enterpriseMonthly.amountMinor, currency: enterpriseMonthly.currency } }], recentPayments: [], recentActivities: [], monthlyMetrics: [{ month: 'Dec 2026', organizations: 1, subscriptions: 1, users: employees.length, verifiedPayments: 1, revenueMinor: enterpriseMonthly.amountMinor }] });
    if (path.startsWith('/platform/organizations/') && path.includes('/leave-types')) return json({ organization: { id: organization.id, name: organization.name }, data: [] });
    if (path.startsWith('/platform/organizations/') && path.includes('/subscription')) return json({ id: 'subscription-1', organizationId: organization.id, planId: enterprisePlan.id, status: 'ACTIVE', startsAt: '2026-01-01T00:00:00.000Z', plan: enterprisePlan, price: enterpriseMonthly, usage: { registeredUsers: employees.length, employeeCount: employees.length, seatLimit: enterprisePlan.entitlements.maxUsers, employeeLimit: enterprisePlan.entitlements.maxEmployees, availableSeats: enterprisePlan.entitlements.maxUsers - employees.length, availableEmployees: enterprisePlan.entitlements.maxEmployees - employees.length, billingInterval: 'MONTHLY', billingTotalMinor: enterpriseMonthly.amountMinor, monthlyTotalMinor: enterpriseMonthly.amountMinor } });
    if (path.startsWith('/platform/organizations/') && parts.length === 3) return json(organization);
    if (path.startsWith('/platform/organizations')) return json({ data: [organization], meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 } });
    if (path.startsWith('/platform/users')) return json(parts.length > 2 ? users[0] : { data: users, meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 } });
    if (path === '/platform/roles') return json([{ id: 'platform-admin-role', key: 'platform_admin', name: 'Platform Admin' }]);
    if (path.startsWith('/platform/plans/modules')) return json([...new Set(subscriptionPlans.flatMap((plan) => [...plan.entitlements.modules]))].map((key) => ({ key, label: key.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) })));
    if (path.startsWith('/platform/plans')) return json(parts.length > 2 ? plans.find((plan) => plan.id === parts[2]) ?? enterprisePlan : plans);
    if (path.startsWith('/platform/subscriptions')) return json({ data: [{ organization, subscription: { id: 'subscription-1', organizationId: organization.id, planId: enterprisePlan.id, status: 'ACTIVE', startsAt: '2026-01-01T00:00:00.000Z', plan: enterprisePlan, price: enterpriseMonthly } }], meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 } });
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
