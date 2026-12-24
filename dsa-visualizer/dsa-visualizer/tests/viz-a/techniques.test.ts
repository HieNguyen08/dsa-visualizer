import { describe, expect, it } from 'vitest';
import { DP_CODE, solveDp, type DpId, type DpInputs } from '@/lib/viz/dynamic-programming';
import { evaluatePostfix, toPostfix, tokenize } from '@/lib/viz/expression';
import { parseInteger, parseIntegerList } from '@/lib/viz/input';
import { addSteps, formatPolynomial, hornerSteps, multiplySteps, parsePolynomial, type Polynomial } from '@/lib/viz/polynomial';
import { SCHEDULER_IDS, schedule, type Job } from '@/lib/viz/scheduler';
import { matchSteps, MATCH_CODE } from '@/lib/viz/string-matching';
import { rng } from './helpers';

const run = (code: string, name: string) => new Function(`${code}\nreturn ${name};`)();

describe('dynamic programming agrees with brute force', () => {
  const random = rng(31);
  const subsets = <T>(items: T[]) => Array.from({ length: 1 << items.length }, (_, mask) => items.filter((_, i) => mask & (1 << i)));
  const isSubsequence = (s: string, t: string) => [...t].reduce((k, ch) => (s[k] === ch ? k + 1 : k), 0) === s.length;
  const last = <K extends DpId>(id: K, input: DpInputs[K]) => {
    const result = solveDp(id, input);
    for (const step of result.steps) {
      expect(step.table).toHaveLength(result.rows.length);
      expect(step.table[0]).toHaveLength(result.cols.length);
      if (step.at !== 'trace') expect(DP_CODE[id].lines[step.at!], `${id}:${step.at}`).toBeDefined();
    }
    return { answer: result.answer, text: result.steps.at(-1)!.result! };
  };

  it('fibonacci', () => {
    const f = (n: number): number => (n < 2 ? n : f(n - 1) + f(n - 2));
    for (let n = 0; n <= 20; n++) expect(last('fibonacci', { n }).answer).toBe(f(n));
  });

  it('LCS and edit distance', () => {
    const edit = (a: string, b: string): number =>
      !a || !b ? a.length + b.length : a[0] === b[0] ? edit(a.slice(1), b.slice(1)) : 1 + Math.min(edit(a.slice(1), b), edit(a, b.slice(1)), edit(a.slice(1), b.slice(1)));
    for (let i = 0; i < 60; i++) {
      const [a, b] = [random.string(random.int(0, 6), 'ABC'), random.string(random.int(0, 6), 'ABC')];
      const best = Math.max(...subsets([...a]).map((s) => s.join('')).filter((s) => isSubsequence(s, b)).map((s) => s.length));
      const { answer, text } = last('lcs', { a, b });
      expect(answer).toBe(best);
      const shown = /"(\w+)"/.exec(text)?.[1] ?? '';
      expect(shown).toHaveLength(best);
      expect(isSubsequence(shown, a) && isSubsequence(shown, b)).toBe(true);
      const distance = last('editdist', { a, b });
      expect(distance.answer).toBe(edit(a, b));
      expect(distance.text.match(/thay|xóa|chèn/g)?.length ?? 0).toBe(distance.answer);
    }
  });

  it('knapsack', () => {
    for (let i = 0; i < 60; i++) {
      const items = Array.from({ length: random.int(1, 6) }, (_, k) => ({ name: `M${k}`, weight: random.int(1, 8), value: random.int(1, 20) }));
      const capacity = random.int(1, 15);
      const value = (s: typeof items) => s.reduce((sum, x) => sum + x.value, 0);
      const fits = subsets(items).filter((s) => s.reduce((sum, x) => sum + x.weight, 0) <= capacity);
      const { answer, text } = last('knapsack', { items, capacity });
      expect(answer).toBe(Math.max(...fits.map(value)));
      expect(value(items.filter((x) => text.includes(x.name)))).toBe(answer);
    }
  });

  it('coin change, including impossible amounts', () => {
    for (let i = 0; i < 60; i++) {
      const coins = [...new Set(random.array(random.int(1, 4), 2, 9))];
      const amount = random.int(0, 20);
      const best = (s: number): number => (s === 0 ? 0 : Math.min(Infinity, ...coins.filter((c) => c <= s).map((c) => 1 + best(s - c))));
      const { answer, text } = last('coinchange', { coins, amount });
      expect(answer).toBe(best(amount));
      if (answer > 0 && answer < Infinity) expect(text.split(':')[1].split('=')[0].split('+').map(Number).reduce((a, b) => a + b)).toBe(amount);
    }
  });

  it('matrix chain', () => {
    const cost = (p: number[]): number => (p.length <= 2 ? 0 : Math.min(...p.slice(1, -1).map((_, k) => cost(p.slice(0, k + 2)) + cost(p.slice(k + 1)) + p[0] * p[k + 1] * p[p.length - 1])));
    for (let i = 0; i < 40; i++) {
      const dimensions = random.array(random.int(2, 7), 1, 40);
      expect(last('matrixchain', { dimensions }).answer).toBe(cost(dimensions));
    }
    expect(last('matrixchain', { dimensions: [40, 20, 30, 10, 30] }).answer).toBe(26000);
  });

  it('LIS', () => {
    const rising = (s: number[]) => s.every((x, i) => i === 0 || s[i - 1] < x);
    for (let i = 0; i < 60; i++) {
      const values = random.array(random.int(1, 9), 0, 15);
      const { answer, text } = last('lis', { values });
      expect(answer).toBe(Math.max(...subsets(values).filter(rising).map((s) => s.length)));
      expect(rising(text.split(': ')[1].slice(0, -1).split(', ').map(Number))).toBe(true);
    }
  });

  it('shows listings that compute the same answers', () => {
    const js = (id: DpId, name: string) => run(DP_CODE[id].code.javascript, name);
    expect(js('fibonacci', 'fibonacci')(12)).toBe(144);
    expect(js('lcs', 'lcs')('ABCBDAB', 'BDCABA')).toHaveLength(4);
    expect(js('editdist', 'editDistance')('KITTEN', 'SITTING')).toBe(3);
    expect(js('knapsack', 'knapsack')([{ weight: 2, value: 3 }, { weight: 3, value: 4 }, { weight: 4, value: 5 }], 6)).toBe(8);
    expect(js('coinchange', 'coinChange')([1, 3, 4], 6)).toBe(2);
    expect(js('matrixchain', 'matrixChain')([40, 20, 30, 10, 30])).toBe(26000);
    expect(js('lis', 'longestIncreasing')([10, 9, 2, 5, 3, 7, 101, 18])).toHaveLength(4);
  });
});

it('string matching finds every occurrence, overlapping ones included', () => {
  const random = rng(41);
  const kmp = run(MATCH_CODE.kmp.code.javascript, 'kmp');
  const bm = run(MATCH_CODE.boyermoore.code.javascript, 'boyerMoore');
  // Regression: a bad character whose last occurrence is index 0 used to cause a jump that is too long.
  const cases = [['CABAB', 'ABAB'], ['AAAA', 'AA'], ['A', 'AB'], ...Array.from({ length: 500 }, () => [random.string(random.int(1, 30), 'ABC'), random.string(random.int(1, 5), 'ABC')])];
  for (const [text, pattern] of cases) {
    const expected: number[] = [];
    for (let at = text.indexOf(pattern); at >= 0; at = text.indexOf(pattern, at + 1)) expected.push(at);
    for (const id of ['kmp', 'boyermoore'] as const) expect(matchSteps(id, text, pattern).at(-1)!.found, `${id} ${text} ${pattern}`).toEqual(expected);
    expect(kmp(text, pattern)).toEqual(expected);
    expect(bm(text, pattern)).toEqual(expected);
  }
});

describe('expressions', () => {
  const postfix = (s: string) => {
    const parsed = tokenize(s);
    if (!parsed.ok) throw new Error(parsed.error);
    return toPostfix(parsed.value).at(-1)!.output;
  };

  it('respects precedence and associativity', () => {
    expect(postfix('A+B*C').join(' ')).toBe('A B C * +');
    expect(postfix('A^B^C').join(' ')).toBe('A B C ^ ^');
    expect(postfix('(A+B)*(C-D)/(E+F)').join(' ')).toBe('A B + C D - * E F + /');
  });

  it('evaluates like JavaScript', () => {
    const random = rng(51);
    const build = (depth: number): string => (depth === 0 || random.int(0, 3) === 0 ? String(random.int(1, 9)) : random.int(0, 2) === 0 ? `(${build(depth - 1)})` : `${build(depth - 1)} ${random.pick(['+', '-', '*', '/'])} ${build(depth - 1)}`);
    let compared = 0;
    for (let i = 0; i < 400; i++) {
      const source = build(3);
      if (source.length > 60) continue;
      const last = evaluatePostfix(postfix(source)).at(-1)!;
      if (last.failed) continue;
      compared++;
      expect(last.stack).toHaveLength(1);
      expect(last.stack[0], source).toBeCloseTo(new Function(`return ${source}`)() as number, 8);
    }
    expect(compared).toBeGreaterThan(200);
    expect(evaluatePostfix(postfix('2^3^2-10')).at(-1)!.stack).toEqual([502]);
    expect(evaluatePostfix(postfix('1/(2-2)')).at(-1)!.failed).toBe(true);
  });

  it.each(['', 'A+', '+A', '-A', 'A B', 'A(B)', '()', '(A', 'A)', 'A++B', 'A$B', '1'.repeat(61), '*A', '1.', '2A'])('rejects "%s"', (s) => expect(tokenize(s).ok).toBe(false));
});

describe('polynomials', () => {
  const value = (p: Polynomial, x: number) => p.reduce((sum, t) => sum + t.coefficient * x ** t.exponent, 0);
  const random = rng(61);
  const parse = (s: string) => {
    const parsed = parsePolynomial(s);
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.value;
  };
  const poly = () => parse(Array.from({ length: random.int(1, 5) }, () => `${random.pick(['+', '-'])}${random.int(0, 9)}x^${random.int(0, 5)}`).join(''));

  it('multiplies, adds and evaluates pointwise', () => {
    for (let i = 0; i < 200; i++) {
      const [p, q] = [poly(), poly()];
      const product = multiplySteps(p, q).at(-1)!.result;
      const sum = addSteps(p, q).at(-1)!.result;
      for (const x of [-2, -1, 0, 1, 3]) {
        // "+ 0" turns -0 into 0.
        expect(value(product, x) + 0).toBe(value(p, x) * value(q, x) + 0);
        expect(value(sum, x) + 0).toBe(value(p, x) + value(q, x) + 0);
        expect(hornerSteps(p, x).at(-1)!.value! + 0).toBe(value(p, x) + 0);
      }
      for (const result of [product, sum]) expect(result.every((t) => t.coefficient !== 0)).toBe(true);
    }
  });

  it('parses and formats', () => {
    expect(formatPolynomial(parse('1 + 3x + 2x^2 - x'))).toBe('2x² + 2x + 1');
    expect(formatPolynomial(parse('0x + 5'))).toBe('5');
    expect(formatPolynomial(parse('-x^2-1'))).toBe('-x² - 1');
    expect(parse('x-x')).toEqual([]);
    for (const bad of ['', 'abc', '2y', 'x^', 'x^99', '2x2', '1..5', 'x++1', '99999']) expect(parsePolynomial(bad).ok, bad).toBe(false);
  });
});

describe.each(SCHEDULER_IDS)('scheduler %s', (id) => {
  const random = rng(71);
  const cases: Job[][] = Array.from({ length: 120 }, () => Array.from({ length: random.int(1, 9) }, (_, i) => ({ id: i * 5 + 1, name: `J${i}`, arrival: random.int(0, 12), duration: random.int(1, 7), priority: random.int(1, 5) })));

  it('conserves time, never overlaps and is only idle when nothing has arrived', () => {
    for (const jobs of cases) {
      const quantum = random.int(1, 4);
      const { slices, metrics, summary, steps } = schedule(id, jobs, quantum);
      slices.forEach((s, i) => i && expect(s.start).toBeGreaterThanOrEqual(slices[i - 1].end));
      for (const job of jobs) {
        const own = slices.filter((s) => s.jobId === job.id);
        const m = metrics[job.id];
        expect(own.reduce((sum, s) => sum + s.end - s.start, 0)).toBe(job.duration);
        expect(own[0].start).toBeGreaterThanOrEqual(job.arrival);
        expect(m.completion).toBe(own.at(-1)!.end);
        expect(m.turnaround).toBe(m.waiting + job.duration);
        expect(m.response).toBe(own[0].start - job.arrival);
        expect(m.response).toBeLessThanOrEqual(m.waiting);
        if (id !== 'rr') expect(m.waiting).toBe(m.response);
      }
      let idle = 0;
      for (let t = 0; t < summary.makespan; t++) {
        if (slices.some((s) => s.start <= t && t < s.end)) continue;
        idle++;
        expect(jobs.some((j) => j.arrival <= t && metrics[j.id].completion > t)).toBe(false);
      }
      expect(jobs.reduce((sum, j) => sum + j.duration, 0) + idle).toBe(summary.makespan);
      expect(summary.throughput).toBeCloseTo(jobs.length / summary.makespan);
      steps.slice(1).forEach((s, i) => expect(s.time).toBeGreaterThanOrEqual(steps[i].time));
      if (id === 'rr') for (const s of slices) expect(s.end - s.start).toBeLessThanOrEqual(quantum);
    }
  });

  it.skipIf(id === 'rr')('picks the right job at every dispatch', () => {
    const key = (j: Job) => ({ fifo: j.arrival, priority: -j.priority, sjf: j.duration, rr: 0 })[id];
    for (const jobs of cases) {
      const { slices } = schedule(id, jobs);
      slices.forEach((s, i) => {
        const waiting = jobs.filter((j) => j.arrival <= s.start && !slices.slice(0, i).some((x) => x.jobId === j.id));
        expect(key(jobs.find((j) => j.id === s.jobId)!)).toBe(Math.min(...waiting.map(key)));
      });
    }
  });
});

it('round robin puts new arrivals ahead of the job whose slice just ended', () => {
  const job = (id: number, arrival: number, duration: number): Job => ({ id, name: `J${id}`, arrival, duration, priority: 1 });
  expect(schedule('rr', [job(1, 0, 4), job(2, 2, 1)], 2).slices.map((s) => s.jobId)).toEqual([1, 2, 1]);
});

it('validates numeric input', () => {
  const limits = { min: -5, max: 5 };
  for (const bad of ['', ' ', '1.5', '12abc', '6', '1e3', '-6', '--1']) expect(parseInteger(bad, limits).ok, bad).toBe(false);
  expect(parseInteger(' -5 ', limits)).toEqual({ ok: true, value: -5 });
  expect(parseIntegerList('1, 2;3  4', { min: 0, max: 9, minLength: 2, maxLength: 4 })).toEqual({ ok: true, value: [1, 2, 3, 4] });
  for (const bad of ['1', '1 2 3 4 5', '1 x', '1 99']) expect(parseIntegerList(bad, { min: 0, max: 9, minLength: 2, maxLength: 4 }).ok).toBe(false);
});
