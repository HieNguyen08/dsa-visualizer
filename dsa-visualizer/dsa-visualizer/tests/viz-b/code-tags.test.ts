import { describe, expect, it } from 'vitest';
import * as bt from '@/components/visualizers-advanced/content/backtracking';
import * as bloomContent from '@/components/visualizers-advanced/content/bloom-filter';
import * as btreeContent from '@/components/visualizers-advanced/content/b-tree';
import * as ringContent from '@/components/visualizers-advanced/content/consistent-hashing';
import * as hullContent from '@/components/visualizers-advanced/content/convex-hull';
import * as fenwickContent from '@/components/visualizers-advanced/content/fenwick-tree';
import * as lruContent from '@/components/visualizers-advanced/content/lru-cache';
import * as manacherContent from '@/components/visualizers-advanced/content/manacher';
import * as rbContent from '@/components/visualizers-advanced/content/red-black-tree';
import * as segmentContent from '@/components/visualizers-advanced/content/segment-tree';
import * as skipContent from '@/components/visualizers-advanced/content/skip-list';
import * as sortContent from '@/components/visualizers-advanced/content/sorting-advanced';
import * as searchContent from '@/components/visualizers-advanced/content/string-algorithms';
import * as saContent from '@/components/visualizers-advanced/content/suffix-array';
import * as stContent from '@/components/visualizers-advanced/content/suffix-tree';
import * as trieContent from '@/components/visualizers-advanced/content/trie';
import * as dsuContent from '@/components/visualizers-advanced/content/union-find';
import * as zContent from '@/components/visualizers-advanced/content/z-algorithm';
import { SUDOKU_PUZZLES, generateMaze, generateQueens, generateSudoku, randomMaze } from '@/lib/viz/backtracking';
import { bloomDemo, bloomQuery } from '@/lib/viz/bloom-filter';
import { btreeDelete, btreeFrom, btreeInsert, btreeKeys, btreeSearch } from '@/lib/viz/b-tree';
import type { AnnotatedCode } from '@/lib/viz/code';
import { lookupKey, ringDemo, setReplicas } from '@/lib/viz/consistent-hashing';
import { HULL_DEMO, generateHull } from '@/lib/viz/convex-hull';
import { fenwickDemo } from '@/lib/viz/fenwick-tree';
import { lruDemo } from '@/lib/viz/lru-cache';
import { generateManacher } from '@/lib/viz/manacher';
import { rbDelete, rbFrom, rbInsert, rbKeys, rbSearch } from '@/lib/viz/red-black-tree';
import { segmentDemo, segmentQuery, segmentRangeAdd } from '@/lib/viz/segment-tree';
import { SKIP_DEMO, skipDelete, skipInsert, skipSearch } from '@/lib/viz/skip-list';
import { ADVANCED_DEMO, generateAdvancedSort, type AdvancedSort } from '@/lib/viz/sorting-advanced';
import { generateSearch, type SearchAlgorithm } from '@/lib/viz/string-algorithms';
import { buildSuffixArray, searchSuffixArray } from '@/lib/viz/suffix-array';
import { buildSuffixTree, longestRepeated, searchSuffixTree } from '@/lib/viz/suffix-tree';
import { trieDelete, trieDemo, triePrefix, trieSearch } from '@/lib/viz/trie';
import { dsuDemo } from '@/lib/viz/union-find';
import { generateZ } from '@/lib/viz/z-algorithm';
import { rng } from './helpers';

type Steps = { at?: string }[];
const keys = [50, 20, 70, 10, 30, 60, 80, 5, 15, 25, 35, 55, 65, 75, 85, 1, 7];
const random = rng(3);
const trie = trieDemo().at(-1)!.state;
const segment = segmentDemo().at(-1)!.state;
const lazySteps = segmentRangeAdd(segment, 0, 4, 3);
const ring = ringDemo().at(-1)!.state;

const cases: [string, AnnotatedCode, Steps][] = [
  ['queens', bt.queensCode, [...generateQueens(5, 'all'), ...generateQueens(3, 'first')]],
  ['sudoku', bt.sudokuCode, SUDOKU_PUZZLES.flatMap((p) => generateSudoku(p.grid))],
  ['maze', bt.mazeCode, generateMaze(randomMaze(11, random))],
  ['bloom', bloomContent.code, [...bloomDemo(32, 3), ...bloomQuery(bloomDemo(32, 3).at(-1)!.state, 'zzz')]],
  ['b-tree insert', btreeContent.insertCode, keys.flatMap((_, i) => btreeInsert(btreeFrom(3, keys.slice(0, i)), keys[i]))],
  ['b-tree delete', btreeContent.deleteCode, keys.flatMap((k) => btreeDelete(btreeFrom(3, keys), k))],
  ['b-tree delete all', btreeContent.deleteCode, drain()],
  ['b-tree search', btreeContent.searchCode, [...btreeSearch(btreeFrom(3, keys), 65), ...btreeSearch(btreeFrom(3, keys), 66)]],
  ['hash ring', ringContent.code, [...ringDemo(), ...setReplicas(ring, 2), ...['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].flatMap((k) => lookupKey(ring, k))]],
  ...(['graham', 'jarvis', 'quickhull'] as const).map((a) => [a, hullContent.codes[a], generateHull(HULL_DEMO, a)] as [string, AnnotatedCode, Steps]),
  ['fenwick', fenwickContent.code, fenwickDemo()],
  ['lru', lruContent.code, lruDemo(3)],
  ['manacher', manacherContent.code, generateManacher('abaababa')],
  ['rb insert', rbContent.insertCode, keys.flatMap((_, i) => rbInsert(rbFrom(keys.slice(0, i)), keys[i]))],
  ['rb delete', rbContent.deleteCode, drainRb()],
  ['rb search', rbContent.searchCode, [...rbSearch(rbFrom(keys), 65), ...rbSearch(rbFrom(keys), 66)]],
  ['segment', segmentContent.code, [...segmentDemo(), ...lazySteps, ...segmentQuery(lazySteps.at(-1)!.state, 1, 1)]],
  ['skip', skipContent.code, [...skipSearch(SKIP_DEMO, 19), ...skipInsert(SKIP_DEMO, 20, random), ...skipDelete(SKIP_DEMO, 9)]],
  ...(Object.keys(sortContent.codes) as AdvancedSort[]).map((a) => [a, sortContent.codes[a], generateAdvancedSort(ADVANCED_DEMO[a], a)] as [string, AnnotatedCode, Steps]),
  ...(Object.keys(searchContent.codes) as SearchAlgorithm[]).map((a) => [a, searchContent.codes[a], [...generateSearch('ABABDABACDABABCABAB', 'ABABCABAB', a), ...generateSearch('AAAA', 'AA', a), ...generateSearch('A', 'AA', a)]] as [string, AnnotatedCode, Steps]),
  ['suffix array naive', saContent.naiveCode, buildSuffixArray('banana', 'naive')],
  ['suffix array doubling', saContent.doublingCode, buildSuffixArray('mississippi', 'doubling')],
  ['suffix array search', saContent.searchCode, searchSuffixArray(buildSuffixArray('banana', 'doubling').at(-1)!, 'an')],
  ['suffix tree build', stContent.buildCode, ['abcabxabcd', 'mississippi', 'aaaaa'].flatMap(buildSuffixTree)],
  ['suffix tree search', stContent.searchCode, ['an', 'nab', 'x', 'banana'].flatMap((p) => searchSuffixTree(buildSuffixTree('banana').at(-1)!.tree, p))],
  ['suffix tree repeat', stContent.repeatCode, longestRepeated(buildSuffixTree('banana').at(-1)!.tree)],
  ['trie', trieContent.code, [...trieDemo(), ...trieSearch(trie, 'CA'), ...trieSearch(trie, 'X'), ...triePrefix(trie, 'CA'), ...trieDelete(trie, 'CATS'), ...trieDelete(trie, 'DOG')]],
  ['union-find', dsuContent.code, dsuDemo(8)],
  ['z', zContent.code, generateZ('aaba', 'aabaacaadaabaaba')],
];

function drain(): Steps {
  let state = btreeFrom(4, keys);
  const all: Steps = [];
  for (const key of btreeKeys(state.root)) {
    const steps = btreeDelete(state, key);
    state = steps.at(-1)!.state;
    all.push(...steps);
  }
  return all;
}

function drainRb(): Steps {
  let root = rbFrom(keys);
  const all: Steps = [];
  for (const key of rbKeys(root)) {
    const steps = rbDelete(root, key);
    root = steps.at(-1)!.root;
    all.push(...steps);
  }
  return all;
}

describe('every step highlights a line that exists in both listings', () => {
  it.each(cases)('%s', (_, code, steps) => {
    const tags = new Set(steps.flatMap((s) => (s.at ? [s.at] : [])));
    expect(tags.size).toBeGreaterThan(0);
    const missing = [...tags].filter((t) => !code.lines[t]?.javascript || !code.lines[t]?.python);
    expect(missing).toEqual([]);
    expect(code.code.javascript + code.code.python).not.toContain('@@');
  });
});
