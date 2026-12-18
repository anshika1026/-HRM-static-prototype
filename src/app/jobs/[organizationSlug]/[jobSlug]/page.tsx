import type { Metadata } from 'next';
import JobDetailClient from './JobDetailClient';

const site = (process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXT_PUBLIC_URL)?.replace(/\/$/, '') ?? 'http://localhost:3000';

type JobMeta = { title: string; description?: string; organization: { name: string }; location?: string; seoSettings?: { metaTitle?: string | null; metaKeywords?: string | null; metaDescription?: string | null; canonicalUrl?: string | null; ogTitle?: string | null; ogDescription?: string | null; ogImageUrl?: string | null } };
export async function generateMetadata({ params }: { params: Promise<{ organizationSlug: string; jobSlug: string }> }): Promise<Metadata> {
  const { organizationSlug, jobSlug } = await params;
  const canonical = `${site}/jobs/${encodeURIComponent(organizationSlug)}/${encodeURIComponent(jobSlug)}`;
  const title = `${organizationSlug === 'suryatech' ? jobSlug.replaceAll('-', ' ').replace(/\b\w/g, (char) => char.toUpperCase()) : 'Open position'} at Suryatech Industries | Suryatech Industries Careers`;
  const description = 'Explore this opportunity and apply to join the Suryatech Industries team.';
  return { title, description, alternates: { canonical }, openGraph: { type: 'website', title, description, url: canonical, siteName: 'Suryatech Industries Careers' }, robots: { index: true, follow: true } };
}

export function generateStaticParams() { return [{ organizationSlug: 'suryatech', jobSlug: 'senior-software-engineer' }, { organizationSlug: 'suryatech', jobSlug: 'people-operations-associate' }]; }

export default function PublicJobPage() { return <JobDetailClient />; }
