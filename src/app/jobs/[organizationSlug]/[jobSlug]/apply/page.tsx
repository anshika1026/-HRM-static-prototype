import ClientPage from './ClientPage';
export function generateStaticParams() { return [{ organizationSlug: 'suryatech', jobSlug: 'senior-software-engineer' }, { organizationSlug: 'suryatech', jobSlug: 'people-operations-associate' }]; }
export default function Page() { return <ClientPage />; }