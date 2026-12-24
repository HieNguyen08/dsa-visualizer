import { describe, expect, it } from 'vitest';
import { computeStreak, utcDay } from '@/lib/server/streak';

describe('computeStreak', () => {
  it.each([
    ['no activity', [], 0, 0],
    ['today only', ['2026-03-01'], 1, 1],
    ['alive until a full day is missed', ['2026-02-27', '2026-02-28'], 2, 2],
    ['broken after a missed day', ['2026-02-26', '2026-02-27'], 0, 2],
    ['unsorted input with duplicates', ['2026-03-01', '2026-02-28', '2026-03-01'], 2, 2],
    ['longest run in the past', ['2025-12-30', '2025-12-31', '2026-01-01', '2026-03-01'], 1, 3],
  ])('%s', (_name, days, current, longest) => {
    expect(computeStreak(days, '2026-03-01')).toEqual({ current, longest });
  });

  it('uses UTC day boundaries', () => {
    expect(utcDay(new Date('2026-03-01T23:59:59.999Z'), -1).toISOString()).toBe('2026-02-28T00:00:00.000Z');
  });
});
