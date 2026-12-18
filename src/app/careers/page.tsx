import type { Metadata } from 'next';
import CareersClient from './CareersClient';

export const metadata: Metadata = {
  title: 'Careers | Suryatech Industries',
  description: 'Explore open roles from roles at Suryatech Industries.',
  alternates: { canonical: '/careers' },
  openGraph: { title: 'Careers | Suryatech Industries', description: 'Explore open roles from roles at Suryatech Industries.' },
};

export default function CareersPage() { return <CareersClient />; }
