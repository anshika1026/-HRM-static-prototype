import ClientPage from './ClientPage';
export const dynamicParams = false;
export function generateStaticParams() { return Array.from({ length: 5 }, (_, index) => ({ caseId: `lifecycle-case-${index + 1}` })); }
export default function Page() { return <ClientPage />; }
