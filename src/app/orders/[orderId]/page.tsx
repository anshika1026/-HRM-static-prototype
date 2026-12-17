import ClientPage from './ClientPage';
export function generateStaticParams() { return [{ orderId: 'order-demo-2026' }]; }
export default function Page() { return <ClientPage />; }