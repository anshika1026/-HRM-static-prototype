import { redirect } from 'next/navigation';

export function LegacyRouteRedirect({ to }: { to: string }): never {
  redirect(to);
}
