import 'server-only';
import { randomBytes } from 'node:crypto';
import { Prisma, type User } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { findUsersByEmail, usernameTaken } from './users';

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
  // A unique violation means a concurrent request won, so look everything up again.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await findOrCreate(identity, attempt);
    } catch (error) {
      const taken = error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
      if (!taken) throw error;
    }
  }
  return null;
}

async function findOrCreate(identity: OAuthIdentity, attempt: number): Promise<User | null> {
  const { provider, providerAccountId } = identity;
  const linked = await prisma.account.findUnique({
    where: { provider_providerAccountId: { provider, providerAccountId } },
    include: { user: true },
  });
  if (linked) return linked.user.isActive ? linked.user : null;

  const email = identity.email.toLowerCase();
  const matches = await findUsersByEmail(email);
  if (matches.length > 0) {
    // Accounts from before the accounts table have an empty password and no link.
    const [existing] = matches;
    if (matches.length > 1 || existing.password || !existing.isActive) return null;
    const accounts = await prisma.account.findMany({ where: { userId: existing.id } });
    // A concurrent sign-in with this same identity may have linked it just now.
    if (accounts.some((a) => a.provider === provider && a.providerAccountId === providerAccountId)) return existing;
    if (accounts.length > 0) return null;
    await prisma.account.create({ data: { provider, providerAccountId, userId: existing.id } });
    return existing;
  }

  const base = email.split('@')[0].replace(/[^a-z0-9_]/g, '').slice(0, 20) || 'user';
  const useBase = attempt === 0 && base.length >= 3 && !(await usernameTaken(base));
  return prisma.user.create({
    data: {
      email,
      username: useBase ? base : `${base}_${randomBytes(3).toString('hex')}`,
      name: identity.name?.slice(0, 80),
      avatar: identity.image,
      accounts: { create: { provider, providerAccountId } },
    },
  });
}
