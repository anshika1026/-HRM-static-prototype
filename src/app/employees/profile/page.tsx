'use client';

import { useEffect, useState } from 'react';
import EmployeeProfile from '@/components/employees/EmployeeProfile';

export default function EmployeeProfileRoute() {
  const [employeeId, setEmployeeId] = useState<string>();
  const [ready, setReady] = useState(false);
  useEffect(() => { setEmployeeId(new URLSearchParams(window.location.search).get('employeeId') ?? undefined); setReady(true); }, []);
  if (!ready || !employeeId) return <p className="p-5 text-sm text-muted-foreground">Opening employee profile…</p>;
  return <EmployeeProfile employeeIdOverride={employeeId} />;
}
