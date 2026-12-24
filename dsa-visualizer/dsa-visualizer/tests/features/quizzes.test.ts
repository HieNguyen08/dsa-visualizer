import { describe, expect, it } from 'vitest';
import { ALGORITHMS } from '@/lib/algorithms';
import { getQuiz } from '@/lib/server/quizzes';

const all = ALGORITHMS.flatMap((a) => getQuiz(a.id)?.questions ?? []);

describe('quizzes', () => {
  it.each(ALGORITHMS.map((a) => a.id))('%s has 4-5 well-formed questions', (id) => {
    const quiz = getQuiz(id);
    expect(quiz).toBeDefined();
    expect(quiz!.questions.length).toBeGreaterThanOrEqual(4);
    expect(quiz!.questions.length).toBeLessThanOrEqual(5);
    for (const { question, options, answer, explanation } of quiz!.questions) {
      expect(question.length).toBeGreaterThan(10);
      expect(explanation.length).toBeGreaterThan(20);
      expect(options).toHaveLength(4);
      expect(new Set(options).size).toBe(4);
      expect(answer).toBeGreaterThanOrEqual(0);
      expect(answer).toBeLessThan(options.length);
    }
  });

  it('returns undefined for unknown ids, including Object.prototype keys', () => {
    expect(getQuiz('nope')).toBeUndefined();
    expect(getQuiz('constructor')).toBeUndefined();
  });

  it('has unique questions and spreads the correct answer over all positions', () => {
    expect(new Set(all.map((q) => q.question)).size).toBe(all.length);
    for (const position of [0, 1, 2, 3]) {
      const share = all.filter((q) => q.answer === position).length / all.length;
      expect(share).toBeGreaterThan(0.17);
      expect(share).toBeLessThan(0.33);
    }
  });

  it('does not give the answer away by always being the longest option', () => {
    const longest = all.filter((q) => q.options.every((o, i) => i === q.answer || o.length < q.options[q.answer].length));
    expect(longest.length / all.length).toBeLessThan(0.5);
  });
});
