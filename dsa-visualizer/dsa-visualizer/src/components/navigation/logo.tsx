import { cn } from '@/lib/utils';

/** Three array cells with the pointer on the middle one. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 24" className={cn('h-6 w-8', className)} aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M11 3H2v11h9M21 3h9v11h-9" />
      </g>
      <rect x="11" y="2" width="10" height="13" className="fill-primary" />
      <path d="M16 17.5 20 23h-8z" className="fill-primary" />
    </svg>
  );
}
