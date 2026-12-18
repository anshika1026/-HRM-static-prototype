/** Compact demo organization mark, separate from PeoplePilot product branding. */
export function OrganizationMark({ className = '' }: { className?: string }) {
  return <span aria-label='S' role='img' className={'inline-grid shrink-0 place-items-center rounded-md bg-gradient-to-br from-teal-700 to-cyan-700 font-bold text-white ' + className}>S</span>;
}
