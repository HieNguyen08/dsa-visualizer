import { expect, it, vi } from 'vitest';
import { GET as getStats } from '@/app/api/admin/stats/route';
import { DELETE as unbookmark, PUT as bookmark } from '@/app/api/bookmarks/[algorithmId]/route';
import { GET as getProgress, POST as postProgress } from '@/app/api/progress/route';
import { POST as postQuiz } from '@/app/api/quiz/route';
import { POST as submit } from '@/app/api/submissions/route';
import type { AdminStatsDto, ProgressDto } from '@/lib/api-types';
import { prisma } from '@/lib/prisma';
import { toDay } from '@/lib/server/streak';
import { createUser, describeDb } from '../helpers/db';
import { request } from '../helpers/http';
import { signInAs } from '../helpers/session';

vi.mock('next-auth', async () => ({ getServerSession: (await import('../helpers/session')).getServerSession }));
vi.mock('@/lib/server/quizzes', () => ({
  getQuiz: (id: string) =>
    id === 'stack'
      ? { questions: [0, 1, 2, 3, 1].map((answer) => ({ question: 'q', options: [], answer, explanation: `e${answer}` })) }
      : undefined,
}));

const progress = async (): Promise<ProgressDto> => (await getProgress()).json();
const lesson = (algorithmId: string) => ({ params: Promise.resolve({ algorithmId }) });

describeDb('learning API', () => {
  it('adds up concurrent progress and marks the UTC day active', async () => {
    const user = await createUser();
    signInAs(user);
    const send = (body: object) => postProgress(request('POST', '/', { algorithmId: 'stack', ...body }));
    const statuses = await Promise.all(Array.from({ length: 5 }, async () => (await send({ minutes: 3 })).status));
    expect(statuses).toEqual(Array(5).fill(200));
    await send({ completed: true });
    await send({ minutes: 1 });

    const result = await progress();
    expect(result.items).toMatchObject([{ algorithmId: 'stack', minutes: 16, completed: true }]);
    expect(result.streak).toEqual({ current: 1, longest: 1 });
    expect(result.activity).toEqual([{ day: toDay(new Date()), count: 7 }]);
    expect((await send({ algorithmId: 'nope' })).status).toBe(404);

    signInAs(await createUser({ role: 'ADMIN' }));
    const stats: AdminStatsDto = await (await getStats()).json();
    expect(stats).toMatchObject({
      activeUsers7d: 1,
      completedLessons: 1,
      popularAlgorithms: [{ algorithmId: 'stack', learners: 1 }],
    });
    expect(stats.dailyActiveUsers.at(-1)).toEqual({ day: toDay(new Date()), count: 1 });
  });

  it('keeps bookmarks per user', async () => {
    signInAs(await createUser());
    await bookmark(request('PUT', '/'), lesson('stack'));
    expect((await bookmark(request('PUT', '/'), lesson('stack'))).status).toBe(204);
    expect((await bookmark(request('PUT', '/'), lesson('nope'))).status).toBe(404);
    expect((await progress()).bookmarks).toEqual(['stack']);
    const owner = await prisma.bookmark.findFirstOrThrow();
    signInAs(await createUser());
    await unbookmark(request('DELETE', '/'), lesson('stack'));
    expect((await progress()).bookmarks).toEqual([]);
    expect(await prisma.bookmark.count({ where: { userId: owner.userId } })).toBe(1);
  });

  it('grades on the server and keeps the best result', async () => {
    signInAs(await createUser());
    const answer = (answers: number[], algorithmId = 'stack') => postQuiz(request('POST', '/', { algorithmId, answers }));
    expect(await (await answer([0, 1, 2, 3, 0])).json()).toEqual({
      score: 80,
      correct: [true, true, true, true, false],
      correctAnswers: [0, 1, 2, 3, 1],
      explanations: ['e0', 'e1', 'e2', 'e3', 'e1'],
    });
    expect((await (await answer([9, 9, 9, 9, 9])).json()).score).toBe(0);
    expect((await progress()).items).toMatchObject([{ score: 80, completed: true, attempts: 2 }]);
    expect((await answer([0])).status).toBe(400);
    expect((await answer([0], 'queue')).status).toBe(404);
  });

  it('derives the submission status from the test counts', async () => {
    signInAs(await createUser());
    const send = (body: object) =>
      submit(request('POST', '/', { challengeId: 'two-sum', code: 'x', testsPassed: 2, totalTests: 2, ...body }));
    expect(await (await send({ testsPassed: 1, status: 'ACCEPTED' })).json()).toMatchObject({ status: 'WRONG_ANSWER' });
    expect((await progress()).solvedChallenges).toEqual([]);
    expect(await (await send({})).json()).toMatchObject({ status: 'ACCEPTED' });
    await send({});
    expect((await progress()).solvedChallenges).toEqual(['two-sum']);
    expect((await send({ testsPassed: 3 })).status).toBe(400);
    expect((await send({ challengeId: '../etc' })).status).toBe(400);
  });

  it('requires sign-in', async () => {
    signInAs(null);
    const responses = await Promise.all([
      getProgress(),
      postProgress(request('POST', '/', {})),
      postQuiz(request('POST', '/', {})),
      submit(request('POST', '/', {})),
      bookmark(request('PUT', '/'), lesson('stack')),
    ]);
    expect(responses.map((r) => r.status)).toEqual(Array(5).fill(401));
  });
});
