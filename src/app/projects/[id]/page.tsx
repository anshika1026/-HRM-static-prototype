import ClientPage from './ClientPage';
export function generateStaticParams() { return Array.from({ length: 10 }, (_, index) => ({ id: `project-${index + 1}` })); }
export default function Page() { return <ClientPage />; }
