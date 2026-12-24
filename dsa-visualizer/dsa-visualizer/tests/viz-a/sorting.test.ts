import { describe, expect, it } from 'vitest';
import { SORT_IDS, sortSteps } from '@/lib/viz/sorting';
import { SORT_CODE } from '@/lib/viz/sorting-code';
import { rng } from './helpers';

const ascending = (a: readonly number[]) => [...a].sort((x, y) => x - y);

describe.each(SORT_IDS)('%s sort', (id) => {
  const random = rng(7);
  const cases = [[], [5], [2, 1], [3, 3, 3], [1, 2, 3, 4, 5], [9, 7, 5, 3, 1], ...Array.from({ length: 60 }, () => random.array(random.int(2, 40), 0, random.pick([3, 99, 999])))];

  it('ends with the same result as Array.sort and does not mutate the input', () => {
    for (const input of cases) {
      const copy = [...input];
      const last = sortSteps(id, input).at(-1)!;
      expect(last.array).toEqual(ascending(input));
      expect(last.sorted).toHaveLength(input.length);
      expect(input).toEqual(copy);
    }
  });

  it('only marks an index as sorted once it holds its final value', () => {
    for (const input of cases) {
      const target = ascending(input);
      for (const step of sortSteps(id, input)) {
        for (const i of step.sorted) expect(step.array[i]).toBe(target[i]);
      }
    }
  });

  it('refers to lines that exist and to indices inside the array', () => {
    const input = random.array(20, 0, 500);
    for (const step of sortSteps(id, input)) {
      if (step.at && !['start', 'done', 'fixed'].includes(step.at)) expect(SORT_CODE[id].lines[step.at], step.at).toBeDefined();
      for (const i of Object.values(step.marks).flat()) expect(i).toBeLessThan(input.length);
    }
  });

  it('shows JavaScript code that really sorts', () => {
    const { javascript } = SORT_CODE[id].code;
    const name = /function (\w+Sort)\(/.exec(javascript)![1];
    const sort = new Function(`${javascript}\nreturn ${name};`)() as (a: number[]) => number[];
    for (const input of cases.filter((c) => c.length)) expect(sort([...input])).toEqual(ascending(input));
  });
});

it('counts comparisons like the textbook on the worst case', () => {
  const reversed = [5, 4, 3, 2, 1];
  for (const id of ['bubble', 'selection', 'insertion', 'quick'] as const) expect(sortSteps(id, reversed).at(-1)!.comparisons).toBe(10);
  expect(sortSteps('bubble', [1, 2, 3, 4, 5]).at(-1)!.comparisons).toBe(4);
});
