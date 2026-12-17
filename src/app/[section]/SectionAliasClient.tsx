'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

const aliases: Record<string, string> = { onboarding: '/lifecycle', employee: '/employee/dashboard', home: '/dashboard', 'manifest.webmanifest': '/dashboard' };

export default function SectionAliasClient() {
  const params = useParams<{ section: string }>();
  const router = useRouter();
  const section = params?.section ?? '';
  useEffect(() => { router.replace(aliases[section] ?? `/${section}`); }, [router, section]);
  return <div role="status" className="p-6 text-sm text-muted-foreground">Opening your workspace…</div>;
}
