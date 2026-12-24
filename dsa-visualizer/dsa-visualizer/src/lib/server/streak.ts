const DAY_MS = 24 * 60 * 60 * 1000;

/** YYYY-MM-DD in UTC. */
export const toDay = (date: Date) => date.toISOString().slice(0, 10);

/** Midnight UTC `offset` days away from the day containing `date`. */
export const utcDay = (date: Date, offset = 0) =>
  new Date((Math.floor(date.getTime() / DAY_MS) + offset) * DAY_MS);

/**
 * Consecutive-day runs from a list of active days. The current run survives until a
 * full day is missed, so it still counts when today has no activity yet.
 */
export function computeStreak(days: string[], today: string): { current: number; longest: number } {
  const numbers = [...new Set(days)].map((d) => Date.parse(d) / DAY_MS).sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  let previous = NaN;
  for (const day of numbers) {
    run = day === previous + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  const isAlive = Date.parse(today) / DAY_MS - previous <= 1;
  return { current: isAlive ? run : 0, longest };
}
