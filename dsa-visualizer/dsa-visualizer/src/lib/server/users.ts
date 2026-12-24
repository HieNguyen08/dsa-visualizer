import 'server-only';
import type { Prisma, User } from '@prisma/client';
import type { MeDto } from '@/lib/api-types';
import { prisma } from '@/lib/prisma';

export const BCRYPT_ROUNDS = 12;

// Prisma's `mode: 'insensitive'` compiles to ILIKE, where "_" in a_b@x.com is a
// wildcard that also matches acb@x.com. lower() compares the exact address.
export async function findUsersByEmail(email: string): Promise<User[]> {
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "users" WHERE lower("email") = lower(${email})`;
  if (rows.length === 0) return [];
  return prisma.user.findMany({
    where: { id: { in: rows.map((r) => r.id) } },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });
}

export async function usernameTaken(username: string): Promise<boolean> {
  const rows = await prisma.$queryRaw<unknown[]>`
    SELECT 1 AS found FROM "users" WHERE lower("username") = lower(${username}) LIMIT 1`;
  return rows.length > 0;
}

/** Serialises changes that could remove an administrator, for the rest of the transaction. */
export async function lockAdminChanges(tx: Prisma.TransactionClient) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('admin-changes'))`;
}

export function toMeDto(user: User): MeDto {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    name: user.name,
    bio: user.bio,
    avatar: user.avatar,
    role: user.role,
    hasPassword: Boolean(user.password),
    createdAt: user.createdAt.toISOString(),
  };
}
