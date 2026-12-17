import ClientPage from './ClientPage';
export function generateStaticParams() { return Array.from({ length: 30 }, (_, index) => ({ id: `employee-${index + 1}` })); }
export default function Page() { return <ClientPage />; }
