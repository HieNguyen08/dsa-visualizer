import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props extends Omit<React.ComponentProps<'select'>, 'children'> {
  options: Record<string, string>;
}

export function NativeSelect({ options, className, ...props }: Props) {
  return (
    <span className={cn('relative inline-flex', className)}>
      <select
        className="h-9 w-full appearance-none rounded-md border border-input bg-card pr-8 pl-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
        {...props}
      >
        {Object.entries(options).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-2.5 right-2.5 size-4 text-muted-foreground" aria-hidden />
    </span>
  );
}
