import ClientPage from './ClientPage';
export function generateStaticParams() { return [{ caseId: 'lifecycle-case-1' }, { caseId: 'lifecycle-case-2' }]; }
export default function Page() { return <ClientPage />; }