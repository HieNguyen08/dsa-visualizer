import { describe, expect, it } from 'vitest';
import { generateManacher } from '@/lib/viz/manacher';
import { generateZ } from '@/lib/viz/z-algorithm';
import { buildSuffixArray, searchSuffixArray } from '@/lib/viz/suffix-array';
import { buildSuffixTree, longestRepeated, searchSuffixTree, suffixTreeLabel, type SuffixTreeSnapshot } from '@/lib/viz/suffix-tree';
import { generateSearch, type SearchAlgorithm } from '@/lib/viz/string-algorithms';
import { trieDelete, trieFrom, trieInsert, triePrefix, trieSearch, trieWords, emptyTrie } from '@/lib/viz/trie';
import { deepFreeze, int, last, occurrences, rng, word } from './helpers';

const samples = (count: number, max: number, min = 1) =>
  Array.from({ length: count }, (_, seed) => {
    const random = rng(seed + 1);
    return { random, text: word(random, int(random, min, max), seed % 3 === 0 ? 'a b' : seed % 3 === 1 ? 'ab' : 'abcd') };
  });

const longestRepeat = (text: string) => {
  let best = 0;
  for (let i = 0; i < text.length; i++)
    for (let j = i + 1; j <= text.length; j++) if (occurrences(text, text.slice(i, j)).length > 1) best = Math.max(best, j - i);
  return best;
};

describe('Manacher', () => {
  it('matches brute force radii, longest palindrome and count', () => {
    for (const { text } of samples(120, 20)) {
      const step = last(generateManacher(text));
      const isPalindrome = (s: string) => s === [...s].reverse().join('');
      const all: string[] = [];
      for (let i = 0; i < text.length; i++) for (let j = i + 1; j <= text.length; j++) if (isPalindrome(text.slice(i, j))) all.push(text.slice(i, j));
      expect(step.total).toBe(all.length);
      expect(step.palindromes[0].text.length).toBe(Math.max(...all.map((p) => p.length)));
      for (const p of step.palindromes) {
        expect(isPalindrome(p.text)).toBe(true);
        expect(text.slice(p.start, p.end + 1)).toBe(p.text);
      }
      step.processed.forEach((_, c) => {
        let r = 0;
        while (c - r - 1 >= 0 && c + r + 1 < step.processed.length && step.processed[c - r - 1] === step.processed[c + r + 1]) r++;
        expect(step.radius[c]).toBe(r);
      });
    }
  });
  it('finds even-length palindromes', () => expect(last(generateManacher('cbbd')).palindromes[0].text).toBe('bb'));
});

describe('Z algorithm', () => {
  it('matches brute force and finds every occurrence', () => {
    for (const { random, text } of samples(120, 24)) {
      const pattern = word(random, int(random, 1, 4), 'ab');
      const step = last(generateZ(pattern, text));
      const s = step.combined;
      for (let i = 1; i < s.length; i++) {
        let k = 0;
        while (i + k < s.length && s[k] === s[i + k]) k++;
        expect(step.z[i]).toBe(k);
      }
      expect(step.matches).toEqual(occurrences(text, pattern));
      expect(step.comparisons).toBeLessThanOrEqual(2 * s.length);
    }
  });
});

describe('string search', () => {
  it.each<SearchAlgorithm>(['naive', 'kmp', 'boyer-moore', 'rabin-karp'])('%s finds every occurrence', (algorithm) => {
    for (const { random, text } of samples(200, 40)) {
      const pattern = word(random, int(random, 1, 6), 'ab');
      const steps = generateSearch(text, pattern, algorithm);
      expect(last(steps).matches).toEqual(occurrences(text, pattern));
      for (const s of steps) {
        if (s.offset !== null) expect(s.offset + pattern.length).toBeLessThanOrEqual(text.length);
        if (s.matched && s.offset !== null) expect(text.slice(s.offset + s.matched[0], s.offset + s.matched[1] + 1)).toBe(pattern.slice(s.matched[0], s.matched[1] + 1));
      }
    }
    expect(last(generateSearch('ABABDABACDABABCABCABCABCAB', 'ABABCAB', algorithm)).matches).toEqual([10]);
    expect(last(generateSearch('điện tử điện', 'điện', algorithm)).matches).toEqual([0, 8]);
  });
});

describe('suffix array', () => {
  it.each(['naive', 'doubling'] as const)('%s matches a naive sort, LCP and search', (method) => {
    for (const { random, text } of samples(100, 14)) {
      const step = last(buildSuffixArray(text, method));
      const expected = Array.from({ length: text.length + 1 }, (_, i) => i).sort((a, b) => (text.slice(a) < text.slice(b) ? -1 : 1));
      expect(step.order).toEqual(expected);
      expected.forEach((start, r) => {
        if (r === 0) return expect(step.lcp[0]).toBe(0);
        const [a, b] = [text.slice(expected[r - 1]), text.slice(start)];
        let k = 0;
        while (k < a.length && k < b.length && a[k] === b[k]) k++;
        expect(step.lcp[r]).toBe(k);
      });
      expect(Math.max(...step.lcp.map((v) => v!))).toBe(longestRepeat(text));
      const pattern = word(random, int(random, 1, 4), 'abc');
      expect(last(searchSuffixArray(step, pattern)).matches).toEqual(occurrences(text, pattern));
    }
  });
});

describe('suffix tree', () => {
  const spell = (tree: SuffixTreeSnapshot, id: number): string => {
    const node = tree.nodes[id];
    return node.parent === null ? '' : spell(tree, node.parent) + suffixTreeLabel(tree, node);
  };
  it('contains exactly the suffixes, with valid links, and answers queries', () => {
    for (const { random, text } of samples(150, 14)) {
      const steps = buildSuffixTree(text);
      deepFreeze(steps);
      const tree = last(steps).tree;
      const nodes = Object.values(tree.nodes);
      const leaves = nodes.filter((n) => n.suffix !== null);
      expect(leaves).toHaveLength(text.length + 1);
      for (const leaf of leaves) expect(spell(tree, leaf.id)).toBe(tree.text.slice(leaf.suffix!));
      for (const node of nodes) {
        const firsts = node.children.map((c) => tree.text[tree.nodes[c].start]);
        expect(new Set(firsts).size).toBe(firsts.length);
        if (node.suffix === null && node.id !== 0) {
          expect(node.children.length).toBeGreaterThanOrEqual(2);
          expect(node.link).not.toBeNull();
          expect(spell(tree, node.link!)).toBe(spell(tree, node.id).slice(1));
        }
      }
      expect(nodes.length).toBeLessThanOrEqual(2 * tree.text.length);
      for (let q = 0; q < 10; q++) {
        const pattern = word(random, int(random, 1, 5), 'abc');
        const result = last(searchSuffixTree(tree, pattern));
        expect(result.positions!.length > 0).toBe(text.includes(pattern));
        expect(result.positions).toEqual(occurrences(text, pattern));
      }
      const repeat = last(longestRepeated(tree));
      expect(repeat.answer!.length).toBe(longestRepeat(text));
      if (repeat.answer) expect(repeat.positions).toEqual(occurrences(text, repeat.answer));
    }
  });
});

describe('trie', () => {
  it('behaves like a Set and never keeps dead branches', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const random = rng(seed);
      const model = new Set<string>();
      let state = emptyTrie();
      for (let i = 0; i < 80; i++) {
        const w = word(random, int(random, 1, 5), 'ABC');
        const remove = random() < 0.45;
        state = deepFreeze(last(remove ? trieDelete(state, w) : trieInsert(state, w)).state);
        if (remove) model.delete(w);
        else model.add(w);
        const expected = [...model].sort();
        expect(trieWords(state)).toEqual(expected);
        const prefixes = new Set(['', ...expected.flatMap((x) => Array.from(x, (_, k) => x.slice(0, k + 1)))]);
        expect(new Set(Object.keys(state))).toEqual(prefixes);
        const q = word(random, int(random, 1, 4), 'ABC');
        expect(last(trieSearch(state, q)).found).toBe(model.has(q));
        expect(last(triePrefix(state, q)).suggestions).toEqual(expected.filter((x) => x.startsWith(q)));
      }
    }
  });
  it('builds from a list', () => expect(trieWords(trieFrom(['DOG', 'CAT', 'DOG']))).toEqual(['CAT', 'DOG']));
});
