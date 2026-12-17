import ClientPage from './ClientPage';
export function generateStaticParams() { return [{ id: 'org-suryatech' }]; }
export default function Page() { return <ClientPage />; }