import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

const site = (
  process.env.NEXT_PUBLIC_APP_URL ??
  process.env.NEXT_PUBLIC_URL ??
  'http://localhost:3000'
).replace(/\/$/, '');

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${site}/careers`,
      changeFrequency: 'hourly',
      priority: 0.8,
    },
  ];

  return [...staticRoutes, ...[
    { slug: 'senior-software-engineer', organization: { slug: 'suryatech' } },
    { slug: 'people-operations-associate', organization: { slug: 'suryatech' } },
  ].map((job) => ({ url: `${site}/jobs/${job.organization.slug}/${job.slug}`, changeFrequency: 'weekly' as const, priority: 0.7 }))];
}
