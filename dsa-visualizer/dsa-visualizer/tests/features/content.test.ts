import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { parseBlocks } from '@/components/ai/parse-blocks';
import { indentLines, newLine } from '@/components/playground/editing';
import { ALGORITHMS, getAlgorithm } from '@/lib/algorithms';
import { getChallenge } from '@/lib/challenges';
import { LEARNING_PATHS, TUTORIALS } from '@/lib/lessons';

describe('learning paths', () => {
  it('only reference real lessons, without repeats inside a path', () => {
    for (const path of LEARNING_PATHS) {
      expect(path.lessons.filter((id) => !getAlgorithm(id))).toEqual([]);
      expect(new Set(path.lessons).size).toBe(path.lessons.length);
    }
  });
  it('cover every lesson', () => {
    const covered = new Set(LEARNING_PATHS.flatMap((p) => p.lessons));
    expect(ALGORITHMS.filter((a) => !covered.has(a.id)).map((a) => a.id)).toEqual([]);
  });
});

describe('tutorials', () => {
  const context = vm.createContext({});
  const code = TUTORIALS.flatMap((t) => t.sections)
    .flatMap((s) => parseBlocks(s.body, true))
    .flatMap((b) => (b.type === 'code' ? [b.code] : []));
  const evaluate = (expression: string) => JSON.parse(JSON.stringify(vm.runInContext(expression, context)));

  it('have unique ids and internal links that exist', () => {
    expect(new Set(TUTORIALS.map((t) => t.id)).size).toBe(TUTORIALS.length);
    const links = TUTORIALS.flatMap((t) => t.sections.flatMap((s) => [...s.body.matchAll(/\]\((\/[^)]*)\)/g)].map((m) => m[1])));
    for (const link of links) expect(ALGORITHMS.some((a) => a.href === link)).toBe(true);
    for (const { practice } of TUTORIALS) {
      const id = /^\/playground\/(.+)$/.exec(practice?.href ?? '')?.[1];
      if (id) expect(getChallenge(id)).toBeDefined();
    }
  });
  it('contain code that works', () => {
    for (const block of code) vm.runInContext(block, context);
    expect(evaluate('[hasDuplicate([1,2,1]), hasDuplicate([1,2]), hasDuplicateFast([1,2,1]), hasDuplicateFast([1,2])]')).toEqual([true, false, true, false]);
    expect(evaluate('[binarySearch([1,3,5],5), binarySearch([1,3,5],4), binarySearch([],1)]')).toEqual([2, -1, -1]);
    expect(evaluate('bubbleSort([5,1,4,2])')).toEqual([1, 2, 4, 5]);
    expect(evaluate('[power(2,10), power(3,5), power(7,0)]')).toEqual([1024, 243, 1]);
    expect(evaluate('[pairWithSum([1,2,4,9],6), pairWithSum([1,2],9)]')).toEqual([[1, 2], null]);
    expect(evaluate('["abcabcbb","bbbb","","abba"].map(longestUnique)')).toEqual([3, 1, 0, 2]);
  });
});

describe('parseBlocks', () => {
  it('separates fences from text and keeps markup literal', () => {
    expect(parseBlocks('a <b>x</b>\n```js\n<script>\n```\nz')).toEqual([
      { type: 'paragraph', text: 'a <b>x</b>' },
      { type: 'code', language: 'js', code: '<script>' },
      { type: 'paragraph', text: 'z' },
    ]);
  });
  it('treats an unclosed fence as code while streaming', () => {
    expect(parseBlocks('```js\nlet a')).toEqual([{ type: 'code', language: 'js', code: 'let a' }]);
  });
  it('only recognises headings and lists in markdown mode', () => {
    expect(parseBlocks('# a\n- b')).toEqual([{ type: 'paragraph', text: '# a\n- b' }]);
    expect(parseBlocks('# a\n- b\n- c\n2. d', true)).toEqual([
      { type: 'heading', text: 'a' },
      { type: 'list', ordered: false, start: 1, items: ['b', 'c'] },
      { type: 'list', ordered: true, start: 2, items: ['d'] },
    ]);
  });
});

describe('editor', () => {
  it('indents and outdents the selected lines', () => {
    expect(indentLines('a\nb\nc', 0, 3, false)).toEqual({ value: '  a\n  b\nc', start: 2, end: 7 });
    expect(indentLines('  a\n b\nc', 2, 6, true)).toEqual({ value: 'a\nb\nc', start: 0, end: 3 });
    expect(indentLines('a\nb', 0, 2, false).value).toBe('  a\nb');
    expect(indentLines('ab', 1, 1, true)).toEqual({ value: 'ab', start: 1, end: 1 });
  });
  it('keeps indentation on new lines', () => {
    expect(newLine('  if (x) {', 10)).toBe('\n    ');
    expect(newLine('  a;', 4)).toBe('\n  ');
  });
});
