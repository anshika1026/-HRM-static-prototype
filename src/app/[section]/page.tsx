import SectionAliasClient from './SectionAliasClient';

export default function SectionAliasPage() {
  return <SectionAliasClient />;
}

export const dynamicParams = false;
export function generateStaticParams() {
  return ['onboarding', 'employee'].map((section) => ({ section }));
}
