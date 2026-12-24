import { cn } from '@/lib/utils';

interface StepExplanationProps {
  text: string;
  /** Pass `player.isPlaying` for fast animations so screen readers are not flooded. */
  quiet?: boolean;
  className?: string;
}

/** Announces what the current step does. */
export function StepExplanation({ text, quiet = false, className }: StepExplanationProps) {
  return (
    <p
      aria-live={quiet ? 'off' : 'polite'}
      aria-atomic="true"
      className={cn('flex min-h-14 items-center rounded-lg border-l-4 border-primary bg-muted/60 px-4 py-2.5 text-sm leading-relaxed text-foreground', className)}
    >
      {text}
    </p>
  );
}
