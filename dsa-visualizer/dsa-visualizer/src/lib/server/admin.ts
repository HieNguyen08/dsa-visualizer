import 'server-only';
import type { Prisma, User } from '@prisma/client';
import type { z } from 'zod';
import { getAlgorithm } from '@/lib/algorithms';
import type { AdminFeedbackDto, AdminStatsDto, AdminUserDto } from '@/lib/api-types';
import { prisma } from '@/lib/prisma';
import type { adminFeedbackUpdateSchema, adminListQuery, adminUserUpdateSchema } from '@/lib/validations';
import { ApiError, notFound } from './api';
import { PAGE_SIZE, afterPosition, decodeCursor, escapeLike, toPage } from './pagination';
import { authorSelect } from './posts';
import { toDay, utcDay } from './streak';
import { lockAdminChanges } from './users';

type ListQuery = z.infer<typeof adminListQuery>;

const contains = (q: string) => ({ contains: escapeLike(q), mode: 'insensitive' as const });
const newestFirst = [{ createdAt: 'desc' as const }, { id: 'desc' as const }];

const userSelect = {
  id: true,
  email: true,
  username: true,
  name: true,
  role: true,
  isActive: true,
  createdAt: true,
  lastActiveAt: true,
  _count: { select: { progress: { where: { completed: true } } } },
} satisfies Prisma.UserSelect;

function toUserDto({ _count, ...user }: Prisma.UserGetPayload<{ select: typeof userSelect }>): AdminUserDto {
  return {
    ...user,
    completedCount: _count.progress,
    createdAt: user.createdAt.toISOString(),
    lastActiveAt: user.lastActiveAt?.toISOString() ?? null,
  };
}

export async function listUsers({ q, cursor }: ListQuery) {
  const rows = await prisma.user.findMany({
    where: {
      AND: [
        q ? { OR: [{ email: contains(q) }, { username: contains(q) }, { name: contains(q) }] } : {},
        afterPosition(decodeCursor(cursor), 'desc'),
      ],
    },
    orderBy: newestFirst,
    take: PAGE_SIZE + 1,
    select: userSelect,
  });
  return toPage(rows, toUserDto);
}

export async function updateUser(admin: User, id: string, input: z.infer<typeof adminUserUpdateSchema>) {
  if (id === admin.id) throw new ApiError(400, 'Bạn không thể tự thay đổi tài khoản của chính mình');
  return prisma.$transaction(async (tx) => {
    await lockAdminChanges(tx);
    // Re-checked under the lock: two admins demoting each other must not both succeed.
    // Since nobody can change themselves, the acting admin always remains.
    const actor = await tx.user.findUnique({ where: { id: admin.id }, select: { role: true, isActive: true } });
    if (!actor?.isActive || actor.role !== 'ADMIN') {
      throw new ApiError(403, 'Bạn không có quyền thực hiện thao tác này');
    }
    const before = await tx.user.findUnique({ where: { id }, select: userSelect });
    if (!before) throw notFound('Không tìm thấy người dùng');

    const role = input.role ?? before.role;
    const isActive = input.isActive ?? before.isActive;
    if (role === before.role && isActive === before.isActive) return toUserDto(before);

    const after = await tx.user.update({
      where: { id },
      data: { role, isActive, sessionVersion: before.isActive && !isActive ? { increment: 1 } : undefined },
      select: userSelect,
    });
    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: 'user.update',
        targetId: id,
        metadata: { from: { role: before.role, isActive: before.isActive }, to: { role, isActive } },
      },
    });
    return toUserDto(after);
  });
}

const feedbackSelect = {
  id: true,
  title: true,
  content: true,
  type: true,
  status: true,
  priority: true,
  createdAt: true,
  author: { select: authorSelect },
} satisfies Prisma.FeedbackSelect;

const toFeedbackDto = (row: Prisma.FeedbackGetPayload<{ select: typeof feedbackSelect }>): AdminFeedbackDto => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
});

export async function listFeedback({ q, cursor }: ListQuery) {
  const rows = await prisma.feedback.findMany({
    where: {
      AND: [
        q ? { OR: [{ title: contains(q) }, { content: contains(q) }] } : {},
        afterPosition(decodeCursor(cursor), 'desc'),
      ],
    },
    orderBy: newestFirst,
    take: PAGE_SIZE + 1,
    select: feedbackSelect,
  });
  return toPage(rows, toFeedbackDto);
}

export async function updateFeedback(admin: User, id: string, input: z.infer<typeof adminFeedbackUpdateSchema>) {
  return prisma.$transaction(async (tx) => {
    const before = await tx.feedback.findUnique({ where: { id }, select: feedbackSelect });
    if (!before) throw notFound('Không tìm thấy góp ý');
    const status = input.status ?? before.status;
    const priority = input.priority ?? before.priority;
    if (status === before.status && priority === before.priority) return toFeedbackDto(before);

    const after = await tx.feedback.update({ where: { id }, data: { status, priority }, select: feedbackSelect });
    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: 'feedback.update',
        targetId: id,
        metadata: {
          from: { status: before.status, priority: before.priority },
          to: { status, priority },
        },
      },
    });
    return toFeedbackDto(after);
  });
}

const STATS_DAYS = 14;
const POPULAR_LIMIT = 5;

export async function getStats(): Promise<AdminStatsDto> {
  const now = new Date();
  const [totalUsers, activeUsers7d, totalPosts, openFeedback, completedLessons, days, algorithms] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { lastActiveAt: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } } }),
    prisma.post.count(),
    prisma.feedback.count({ where: { status: { in: ['PENDING', 'IN_PROGRESS'] } } }),
    prisma.progress.count({ where: { completed: true } }),
    prisma.activityDay.groupBy({
      by: ['day'],
      where: { day: { gte: utcDay(now, 1 - STATS_DAYS) } },
      _count: { _all: true },
    }),
    prisma.progress.groupBy({
      by: ['algorithmName'],
      _count: { _all: true },
      orderBy: [{ _count: { algorithmName: 'desc' } }, { algorithmName: 'asc' }],
    }),
  ]);
  const usersByDay = new Map(days.map((d) => [toDay(d.day), d._count._all]));
  return {
    totalUsers,
    activeUsers7d,
    totalPosts,
    openFeedback,
    completedLessons,
    dailyActiveUsers: Array.from({ length: STATS_DAYS }, (_, i) => {
      const day = toDay(utcDay(now, i + 1 - STATS_DAYS));
      return { day, count: usersByDay.get(day) ?? 0 };
    }),
    popularAlgorithms: algorithms
      .filter((a) => getAlgorithm(a.algorithmName))
      .slice(0, POPULAR_LIMIT)
      .map((a) => ({ algorithmId: a.algorithmName, learners: a._count._all })),
  };
}
