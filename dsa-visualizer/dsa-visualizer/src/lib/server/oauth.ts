import 'server-only';
import { randomBytes } from 'node:crypto';
import { Prisma, type User } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export interface OAuthIdentity {
  provider: string;
  providerAccountId: string;
  /** Must already be verified by the provider. */
  email: string;
  name?: string | null;
  image?: string | null;
}

/**
 * Finds or creates the user behind an OAuth identity. Returns null when the email
 * belongs to a password account: linking there would let whoever registered the
 * address first share the account with its real owner.
 */
export async function resolveOAuthUser(identity: OAuthIdentity): Promise<User | null> {
  const { provider, providerAccountId } = identity;
  const linked = await prisma.account.findUnique({
    where: { provider_providerAccountId: { provider, providerAccountId } },
    include: { user: true },
  });
  if (linked) return linked.user.isActive ? linked.user : null;

  const email = identity.email.toLowerCase();
  const existing = await prisma.user.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
    include: { accounts: true },
  });
  if (existing) {
    // Accounts from before the accounts table have an empty password and no link.
    const isLegacyOAuth = !existing.password && existing.accounts.length === 0;
    if (!isLegacyOAuth || !existing.isActive) return null;
    await prisma.account.create({ data: { provider, providerAccountId, userId: existing.id } });
    return existing;
  }

  const base = email.split('@')[0].replace(/[^a-z0-9_]/g, '').slice(0, 20) || 'user';
  for (let attempt = 0; attempt < 5; attempt++) {
    const username = attempt === 0 && base.length >= 3 ? base : `${base}_${randomBytes(3).toString('hex')}`;
    try {
      return await prisma.user.create({
        data: {
          email,
          username,
          name: identity.name?.slice(0, 80),
          avatar: identity.image,
          accounts: { create: { provider, providerAccountId } },
        },
      });
    } catch (error) {
      const taken = error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
      if (!taken) throw error;
    }
  }
  return null;
}
