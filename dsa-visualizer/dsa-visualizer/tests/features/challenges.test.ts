import { describe, expect, it } from 'vitest';
import { getAlgorithm } from '@/lib/algorithms';
import { CHALLENGES, getChallenge, testInput, type Challenge } from '@/lib/challenges';
import { matches } from '@/lib/runner/compare';
import { runWorker } from './sandbox';

async function judge(challenge: Challenge, code: string) {
  const { entry, kind = 'function', tests, compare } = challenge;
  const messages = await runWorker({ code, entry, kind, inputs: tests.map(testInput) });
  const results = messages.filter((m) => m.type === 'result');
  return tests.map((test, i) => !results[i]?.error && !!results[i] && matches(results[i].value, test.expected, compare));
}

describe('challenges', () => {
  it('has at least 15 challenges covering every difficulty, with unique ids', () => {
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(15);
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length);
    expect(new Set(CHALLENGES.map((c) => c.difficulty)).size).toBe(3);
    expect(getChallenge('two-sum')?.id).toBe('two-sum');
    expect(getChallenge('nope')).toBeUndefined();
  });

  describe.each(CHALLENGES.map((c) => [c.id, c] as const))('%s', (_, challenge) => {
    it('is well formed', () => {
      expect(getAlgorithm(challenge.algorithmId)).toBeDefined();
      expect(challenge.hints.length).toBeGreaterThan(0);
      expect(challenge.starter).toContain(challenge.entry);
      expect(challenge.solution).toContain(challenge.entry);
      expect(challenge.tests.some((t) => t.visible)).toBe(true);
      expect(challenge.tests.some((t) => !t.visible)).toBe(true);
      expect(challenge.tests.length).toBeLessThanOrEqual(100);
      expect(challenge.id.length).toBeLessThanOrEqual(60);
    });
    it('reference solution passes every test', async () => {
      const passed = await judge(challenge, challenge.solution);
      expect(challenge.tests.filter((_, i) => !passed[i]).map((t) => t.name ?? 'unnamed')).toEqual([]);
    });
    it('starter code does not pass', async () => {
      expect((await judge(challenge, challenge.starter)).every(Boolean)).toBe(false);
    });
  });
});
