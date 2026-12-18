import type { MetadataRoute } from 'next';
import { ORGANIZATION_BRAND } from '@/lib/organization-brand';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${ORGANIZATION_BRAND.name} HRM & Payroll`,
    short_name: ORGANIZATION_BRAND.shortName,
    description: `${ORGANIZATION_BRAND.name} human resource management and payroll workspace.`,
    start_url: '/',
    display: 'standalone',
    background_color: '#061D3B',
    theme_color: '#061D3B',
    icons: [
      {
        src: ORGANIZATION_BRAND.markPath,
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
