import { describe, expect, it } from 'vitest';
import { parseResult } from '@/lib/runner/client';
import { formatValue, matches } from '@/lib/runner/compare';
import { runWorker } from './sandbox';

describe('matches', () => {
  it('compares nested values exactly by default', () => {
    expect(matches([1, [2, { a: 'x' }]], [1, [2, { a: 'x' }]])).toBe(true);
    expect(matches([2, 1], [1, 2])).toBe(false);
    expect(matches('1', 1)).toBe(false);
    expect(matches(undefined, null)).toBe(false);
    expect(matches(NaN, NaN)).toBe(true);
    expect(matches(-0, 0)).toBe(true);
    expect(matches({ 0: 1 }, [1])).toBe(false);
    expect(matches([], {})).toBe(false);
    expect(matches({ a: 1, b: 2 }, { a: 1 })).toBe(false);
    expect(matches({ b: undefined }, { a: undefined })).toBe(false);
  });

  it('supports order-insensitive lists as multisets', () => {
    expect(matches([2, 1], [1, 2], 'unordered')).toBe(true);
    expect(matches([1, 1, 2], [1, 2, 2], 'unordered')).toBe(false);
    expect(matches([[2, 1]], [[1, 2]], 'unordered')).toBe(false);
    expect(matches([['b'], ['c', 'a']], [['a', 'c'], ['b']], 'unordered-deep')).toBe(true);
    // Array holes must not count as matches.
    expect(matches(new Array(2), [1, 2], 'unordered')).toBe(false);
  });

  it('terminates on cyclic answers', () => {
    const cyclic: unknown[] = [];
    cyclic.push(cyclic);
    expect(matches(cyclic, [[[1]]])).toBe(false);
    expect(formatValue(cyclic)).toContain('...');
  });
});

describe('formatValue', () => {
  it('is readable and bounded', () => {
    expect(formatValue({ a: [1, 'x', null] })).toBe('{ a: [1, "x", null] }');
    expect(formatValue(Array(1e6).fill(1)).length).toBeLessThan(500);
    expect(formatValue(Array(1e6).fill(1))).toContain('1000000 phần tử');
    expect(formatValue('a'.repeat(1e6)).length).toBeLessThan(400);
  });
});

describe('sandbox worker', () => {
  it('reports results, console output and runtime errors per input', async () => {
    const code = 'function f(x) { console.log("x =", x, [1, { a: "b" }]); if (x > 1) throw new RangeError("big"); return x * 2; }';
    const messages = await runWorker({ code, entry: 'f', inputs: [[1], [2]] });
    const results = messages.filter((m) => m.type === 'result');
    expect(results[0]).toMatchObject({ index: 0, value: 2, logs: [{ level: 'log', text: 'x = 1 [1, {a: "b"}]' }] });
    expect(results[1]).toMatchObject({ index: 1, error: 'RangeError: big' });
    expect(messages.at(-1)).toEqual({ type: 'done' });
  });

  it('reports syntax errors and missing entry points', async () => {
    const syntax = await runWorker({ code: 'function f( {', entry: 'f', inputs: [[]] });
    expect(syntax.at(-1)).toMatchObject({ type: 'fatal', error: expect.stringContaining('SyntaxError') });
    const missing = await runWorker({ code: 'const g = 1; // note', entry: 'f', inputs: [[]] });
    expect(missing.at(-1)).toMatchObject({ type: 'fatal', error: expect.stringContaining('"f"') });
  });

  it('caps console output', async () => {
    const [, , result] = await runWorker({ code: 'const f = () => { for (let i = 0; i < 1e4; i++) console.log("y".repeat(1e4)); }', entry: 'f', inputs: [[]] });
    expect(result.logs!.length).toBeLessThanOrEqual(201);
    expect(result.logs![0].text.length).toBe(2000);
  });

  it('awaits async functions and survives results that cannot be cloned', async () => {
    const ok = await runWorker({ code: 'const f = async () => 5', entry: 'f', inputs: [[]] });
    expect(ok.find((m) => m.type === 'result')?.value).toBe(5);
    const bad = await runWorker({ code: 'const f = () => () => 1', entry: 'f', inputs: [[], []] });
    expect(bad.filter((m) => m.type === 'result').every((m) => m.error)).toBe(true);
  });
});

describe('parseResult', () => {
  it('rejects malformed messages from the frame', () => {
    expect(parseResult({ index: 1, durationMs: 1 }, 0)).toBeNull();
    expect(parseResult({ index: 0, durationMs: 'x' }, 0)).toBeNull();
    expect(parseResult({ index: 0, durationMs: 1, value: 3, logs: 'no' }, 0)).toEqual({ index: 0, durationMs: 1, value: 3, logs: [] });
  });
});
