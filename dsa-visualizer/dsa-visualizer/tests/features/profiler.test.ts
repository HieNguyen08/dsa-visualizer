import { describe, expect, it } from 'vitest';
import {
  BENCHMARKS,
  bestGrowth,
  buildProfileCode,
  buildProfileInputs,
  fitGrowth,
  formatMs,
  GROWTH_IDS,
  GROWTHS,
  PROFILE_ENTRY,
  readMeasurement,
  SIZES,
} from '@/lib/runner/profiler';
import { runWorker } from './sandbox';

const shuffled = [9, 3, 100, 20, 1, 7, 3, 0, 55, 4];
const sorted = [...shuffled].sort((a, b) => a - b);
const samples: Record<string, [unknown[], unknown][]> = {
  'linear-search': [[[[1, 2, -1]], 2], [[[1, 2]], -1]],
  'binary-search': [[[[2, 4, 6], 6], 2], [[[2, 4, 6], 5], -1], [[[], 1], -1]],
  'duplicate-nested': [[[[1, 2, 1]], true], [[[1, 2]], false]],
  'duplicate-set': [[[[1, 2, 1]], true], [[[1, 2]], false]],
  'fibonacci-recursive': [[[10], 55], [[1], 1]],
  'fibonacci-loop': [[[10], 55], [[0], 0]],
};

describe('benchmarks', () => {
  it.each(BENCHMARKS.map((b) => [b.id, b] as const))('%s computes the right answer', async (id, benchmark) => {
    const cases = samples[id] ?? [shuffled, sorted, [...sorted].reverse(), [], [1]].map((a) => [[a], [...a].sort((x, y) => x - y)]);
    const messages = await runWorker({ code: benchmark.code, entry: 'run', inputs: cases.map(([input]) => input as unknown[]) });
    const values = messages.filter((m) => m.type === 'result').map((m) => m.value);
    expect(values).toEqual(cases.map(([, expected]) => expected));
  });

  it('measures through the sandbox harness', async () => {
    const sizes = [200, 400];
    const messages = await runWorker(
      { code: buildProfileCode(BENCHMARKS[0].code), entry: PROFILE_ENTRY, inputs: buildProfileInputs(sizes, 'array', 'random') },
      10_000,
    );
    const results = messages.filter((m) => m.type === 'result');
    expect(results).toHaveLength(3);
    const points = results.map((r) => readMeasurement({ index: r.index!, value: r.value, durationMs: 0, logs: [] }, sizes));
    expect(points[0]).toBeNull();
    expect(points[1]!.n).toBe(200);
    expect(points[1]!.ms).toBeGreaterThan(0);
    expect(points[1]!.min).toBeLessThanOrEqual(points[1]!.ms);
  });
});

describe('growth fitting', () => {
  it.each(GROWTH_IDS)('recognises %s with 5%% noise', (growth) => {
    const points = SIZES[growth].map((n, i) => ({ n, ms: 0.003 * GROWTHS[growth].f(n) * (i % 2 ? 1.05 : 0.95) }));
    expect(bestGrowth(points)).toBe(growth);
    expect(fitGrowth(points, growth).scale).toBeCloseTo(0.003, 3);
  });
  it('rejects malformed measurements', () => {
    const result = (value: unknown) => ({ index: 1, value, durationMs: 0, logs: [] });
    expect(readMeasurement(result({ ms: 'x' }), [10])).toBeNull();
    expect(readMeasurement(result({ ms: NaN, min: 1, max: 1, calls: 1 }), [10])).toBeNull();
    expect(readMeasurement(result(5), [10])).toBeNull();
  });
  it('formats durations with a readable unit', () => {
    expect(formatMs(12.345)).toBe('12,3 ms');
    expect(formatMs(0.0123)).toBe('12,3 µs');
    expect(formatMs(0.00002)).toBe('20 ns');
    expect(formatMs(1234)).toBe('1.234 ms');
    expect(formatMs(0.18125000000873)).toBe('181 µs');
  });
});
