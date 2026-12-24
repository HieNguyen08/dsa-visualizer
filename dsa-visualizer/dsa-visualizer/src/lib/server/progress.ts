import 'server-only';
import type { Prisma, Progress } from '@prisma/client';
import type { z } from 'zod';
import { getAlgorithm, QUIZ_PASS_SCORE, type Algorithm } from '@/lib/algorithms';
import type { ProgressDto, ProgressItemDto, QuizResultDto } from '@/lib/api-types';
import { prisma } from '@/lib/prisma';
import type { progressSchema, quizResultSchema, submissionSchema } from '@/lib/validations';
import { ApiError, notFound } from './api';
import { getQuiz } from './quizzes';
import { computeStreak, toDay, utcDay } from './streak';

export function requireAlgorithm(id: string): Algorithm {
  const algorithm = getAlgorithm(id);
  if (!algorithm) throw notFound('Không tìm thấy bài học');
  return algorithm;
}

const toItemDto = (row: Progress): ProgressItemDto => ({
  algorithmId: row.algorithmName,
  completed: row.completed,
  score: row.score,
  minutes: row.timeSpent,
  attempts: row.attempts,
  updatedAt: row.updatedAt.toISOString(),
});

const progressKey = (userId: string, algorithm: Algorithm) => ({
  userId,
  algorithmType: algorithm.category,
  algorithmName: algorithm.id,
});

/** Counts one learning action towards today's streak. */
async function recordActivity(tx: Prisma.TransactionClient, userId: string) {
  const now = new Date();
  const day = utcDay(now);
  await tx.activityDay.upsert({
    where: { userId_day: { userId, day } },
    create: { userId, day, count: 1 },
    update: { count: { increment: 1 } },
  });
  await tx.user.update({ where: { id: userId }, data: { lastActiveAt: now }, select: { id: true } });
}

export async function getProgress(userId: string): Promise<ProgressDto> {
  const [rows, bookmarks, days, solved] = await Promise.all([
    prisma.progress.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } }),
    prisma.bookmark.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.activityDay.findMany({ where: { userId }, orderBy: { day: 'asc' } }),
    prisma.codeSubmission.findMany({
      where: { userId, status: 'ACCEPTED' },
      distinct: ['challengeId'],
      select: { challengeId: true },
    }),
  ]);
  const today = new Date();
  const activity = days.map((d) => ({ day: toDay(d.day), count: d.count }));
  const firstDay = toDay(utcDay(today, -364));
  return {
    // Rows for lessons that no longer exist, or moved category, stay out of the totals.
    items: rows.filter((r) => getAlgorithm(r.algorithmName)?.category === r.algorithmType).map(toItemDto),
    bookmarks: bookmarks.map((b) => b.algorithmId).filter((id) => getAlgorithm(id)),
    streak: computeStreak(activity.map((a) => a.day), toDay(today)),
    activity: activity.filter((a) => a.day >= firstDay),
    solvedChallenges: solved.map((s) => s.challengeId),
  };
}

export async function saveProgress(userId: string, input: z.infer<typeof progressSchema>): Promise<ProgressItemDto> {
  const key = progressKey(userId, requireAlgorithm(input.algorithmId));
  return prisma.$transaction(async (tx) => {
    const row = await tx.progress.upsert({
      where: { userId_algorithmType_algorithmName: key },
      create: { ...key, completed: input.completed ?? false, timeSpent: input.minutes },
      update: { completed: input.completed, timeSpent: { increment: input.minutes } },
    });
    await recordActivity(tx, userId);
    return toItemDto(row);
  });
}

export async function gradeQuiz(userId: string, input: z.infer<typeof quizResultSchema>): Promise<QuizResultDto> {
  const key = progressKey(userId, requireAlgorithm(input.algorithmId));
  const questions = getQuiz(input.algorithmId)?.questions ?? [];
  if (questions.length === 0) throw notFound('Bài học này chưa có câu hỏi ôn tập');
  if (input.answers.length !== questions.length) {
    throw new ApiError(400, `Cần trả lời đủ ${questions.length} câu hỏi`);
  }
  const correct = questions.map((q, i) => q.answer === input.answers[i]);
  const score = Math.round((correct.filter(Boolean).length / questions.length) * 100);
  const passed = score >= QUIZ_PASS_SCORE;

  await prisma.$transaction(async (tx) => {
    const { id } = await tx.progress.upsert({
      where: { userId_algorithmType_algorithmName: key },
      create: { ...key, score, completed: passed, attempts: 1 },
      // A failed retake must not undo an earlier completion.
      update: { attempts: { increment: 1 }, completed: passed ? true : undefined },
    });
    await tx.progress.updateMany({ where: { id, score: { lt: score } }, data: { score } });
    await recordActivity(tx, userId);
  });
  return {
    score,
    correct,
    correctAnswers: questions.map((q) => q.answer),
    explanations: questions.map((q) => q.explanation),
  };
}

export async function saveSubmission(userId: string, input: z.infer<typeof submissionSchema>) {
  const { challengeId, code, testsPassed, totalTests, executionTime } = input;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(challengeId)) throw new ApiError(400, 'Mã bài thực hành không hợp lệ');
  if (testsPassed > totalTests) throw new ApiError(400, 'Số test đạt không thể lớn hơn tổng số test');
  return prisma.$transaction(async (tx) => {
    const submission = await tx.codeSubmission.create({
      data: {
        userId,
        challengeId,
        code,
        language: 'JAVASCRIPT',
        testsPassed,
        totalTests,
        executionTime,
        score: Math.round((testsPassed / totalTests) * 100),
        status: testsPassed === totalTests ? 'ACCEPTED' : 'WRONG_ANSWER',
      },
      select: { id: true, status: true },
    });
    await recordActivity(tx, userId);
    return submission;
  });
}

export async function setBookmark(userId: string, algorithmId: string, saved: boolean) {
  requireAlgorithm(algorithmId);
  if (saved) await prisma.bookmark.createMany({ data: { userId, algorithmId }, skipDuplicates: true });
  else await prisma.bookmark.deleteMany({ where: { userId, algorithmId } });
}
