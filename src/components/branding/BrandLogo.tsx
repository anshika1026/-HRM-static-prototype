import Image from 'next/image';
import { ORGANIZATION_BRAND } from '@/lib/organization-brand';

/** Central organization logo used across public pages and workspaces. */
export function BrandLogo({
  className = '',
  label = true,
  priority = false,
}: {
  className?: string;
  label?: boolean;
  priority?: boolean;
}) {
  return (
    <span
      className={`relative inline-block shrink-0 ${className}`}
      aria-label={label ? ORGANIZATION_BRAND.name : undefined}
      role={label ? 'img' : undefined}
    >
      <Image
        src={ORGANIZATION_BRAND.logoPath}
        alt=""
        width={1544}
        height={442}
        priority={priority}
        sizes="(max-width: 768px) 180px, 240px"
        className="block h-full w-full object-contain"
      />
    </span>
  );
}

/** Compact organization mark for collapsed navigation and avatars. */
export function BrandMark({ className = '', priority = false }: { className?: string; priority?: boolean }) {
  return (
    <span className={`relative inline-block shrink-0 ${className}`} role="img" aria-label={ORGANIZATION_BRAND.shortName}>
      <Image
        src={ORGANIZATION_BRAND.markPath}
        alt=""
        width={128}
        height={128}
        priority={priority}
        sizes="32px"
        className="block h-full w-full object-contain"
      />
    </span>
  );
}
