import SectionAliasClient from './SectionAliasClient';

export default function SectionAliasPage() {
  return <SectionAliasClient />;
}

export const dynamicParams = false;
export function generateStaticParams() {
  return ['assets','helpdesk','vendors','training','engagement','subscription','policies','notifications','onboarding','lifecycle','documents','projects','reports','recruitment','attendance','payroll','leave','employees','profile','settings','employee','manifest.webmanifest'].map((section) => ({ section }));
}
