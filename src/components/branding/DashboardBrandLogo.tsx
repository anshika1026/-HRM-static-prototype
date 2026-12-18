import type { AuthUser } from '@/lib/auth';
import { BrandLogo } from './BrandLogo';

/** Shared organization logo for authenticated workspaces. */
export function DashboardBrandLogo({ user, className = '', priority = false }: { user?: AuthUser | null; className?: string; priority?: boolean }) {
  void user;
  return <BrandLogo className={className} priority={priority} />;
}
