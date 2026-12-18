import Image from 'next/image';

/** PeoplePilot product logo used by the application shell. */
export function BrandLogo({ className = '', label = true, priority = false }: { className?: string; label?: boolean; priority?: boolean }) {
  return <span className={'relative inline-block shrink-0 ' + className} aria-label={label ? 'PeoplePilot HRM & Payroll' : undefined} role={label ? 'img' : undefined}>
    <Image src='/brand/people-pilot-logo.png' alt='' width={1544} height={442} priority={priority} sizes='(max-width: 768px) 180px, 240px' className='block h-full w-full object-contain' />
  </span>;
}

/** Product mark used in the collapsed sidebar. */
export function BrandMark({ className = '', priority = false }: { className?: string; priority?: boolean }) {
  return <span className={'relative inline-block shrink-0 ' + className} role='img' aria-label='PeoplePilot'>
    <Image src='/brand/people-pilot-mark.png' alt='' width={318} height={235} priority={priority} sizes='32px' className='block h-full w-full object-contain' />
  </span>;
}
