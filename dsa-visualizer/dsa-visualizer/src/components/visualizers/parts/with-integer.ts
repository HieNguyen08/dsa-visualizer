import { parseInteger } from '@/lib/viz/input';

/** Turns a handler for a valid integer into an OpForm action that reports bad input. */
export const withInteger =
  (field: string, limits: { min: number; max: number; name?: string }, handler: (value: number) => void) =>
  (values: Record<string, string>): string | void => {
    const parsed = parseInteger(values[field], limits);
    if (!parsed.ok) return parsed.error;
    handler(parsed.value);
  };
