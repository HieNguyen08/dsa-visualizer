import bcrypt from 'bcryptjs';
import type { CredentialsConfig } from 'next-auth/providers/credentials';
import { expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/server/auth';
import { resolveOAuthUser } from '@/lib/server/oauth';
import { clientIp, rateLimit } from '@/lib/server/rate-limit';
import { createUser, describeDb } from '../helpers/db';

const identity = (email: string, providerAccountId = '1') => ({ provider: 'github', providerAccountId, email });

describeDb('OAuth linking', () => {
  it('refuses to link to a password account', async () => {
    const user = await createUser({ email: 'owner@example.com' });
    expect(await resolveOAuthUser(identity('Owner@Example.com'))).toBeNull();
    expect(await prisma.account.count({ where: { userId: user.id } })).toBe(0);
  });

  it('links a legacy OAuth account once and keeps later identities out', async () => {
    const legacy = await createUser({ email: 'Old@Example.com', password: '' });
    expect((await resolveOAuthUser(identity('old@example.com')))?.id).toBe(legacy.id);
    expect((await resolveOAuthUser(identity('changed@example.com')))?.id).toBe(legacy.id);
    expect(await resolveOAuthUser(identity('old@example.com', '2'))).toBeNull();
  });

  it('does not treat "_" in an address as a wildcard', async () => {
    const victim = await createUser({ email: 'acb@example.com', password: null });
    const attacker = await resolveOAuthUser(identity('a_b@example.com'));
    expect(attacker?.id).not.toBe(victim.id);
    expect(attacker?.email).toBe('a_b@example.com');
  });

  it('refuses ambiguous addresses and deactivated users', async () => {
    await createUser({ email: 'Dup@example.com', password: '' });
    await createUser({ email: 'dup@example.com', password: '' });
    await createUser({ email: 'banned@example.com', password: '', isActive: false });
    expect(await resolveOAuthUser(identity('dup@example.com'))).toBeNull();
    expect(await resolveOAuthUser(identity('banned@example.com', '2'))).toBeNull();
  });

  it('gives concurrent first sign-ins the same user', async () => {
    await createUser({ username: 'New' });
    const users = await Promise.all(Array.from({ length: 5 }, () => resolveOAuthUser(identity('new@example.com'))));
    expect(new Set(users.map((u) => u?.id)).size).toBe(1);
    expect(users[0]?.username).toMatch(/^new_[0-9a-f]{6}$/);
  });
});

describeDb('credentials sign-in', () => {
  const { authorize } = (authOptions.providers[0] as unknown as { options: CredentialsConfig }).options;
  const signIn = (email: string, password: string) =>
    authorize({ email, password }, { headers: { 'x-forwarded-for': '10.0.0.1' } } as never);

  it('accepts only the exact active user', async () => {
    const password = await bcrypt.hash('correct horse', 4);
    const user = await createUser({ email: 'Acb@example.com', password });
    await createUser({ email: 'off@example.com', password, isActive: false });
    await createUser({ email: 'oauth@example.com', password: null });
    expect(await signIn('acb@example.com', 'correct horse')).toMatchObject({ id: user.id });
    expect(await signIn('a_b@example.com', 'correct horse')).toBeNull();
    expect(await signIn('acb@example.com', 'wrong')).toBeNull();
    expect(await signIn('off@example.com', 'correct horse')).toBeNull();
    expect(await signIn('oauth@example.com', '')).toBeNull();
  });

  it('limits attempts per address', async () => {
    for (let i = 0; i < 10; i++) expect(await signIn('nobody@example.com', 'x')).toBeNull();
    await expect(signIn('nobody@example.com', 'x')).rejects.toThrow('RateLimited');
  }, 20_000);
});

describeDb('rate limiter', () => {
  it('admits exactly the limit under concurrency', async () => {
    const results = await Promise.all(Array.from({ length: 30 }, () => rateLimit('k', 10, 60)));
    expect(results.filter((r) => r.ok)).toHaveLength(10);
    expect(results[0].retryAfterSeconds).toBeGreaterThan(50);
    expect(results[0].retryAfterSeconds).toBeLessThanOrEqual(60);
  });

  it('starts a new window after the old one expires', async () => {
    await rateLimit('k', 1, 60);
    expect((await rateLimit('k', 1, 60)).ok).toBe(false);
    await prisma.rateLimit.update({ where: { key: 'k' }, data: { resetAt: new Date(Date.now() - 1) } });
    expect((await rateLimit('k', 1, 60)).ok).toBe(true);
  });

  it('ignores client-controlled address headers', () => {
    const headers = { 'x-forwarded-for': '6.6.6.6, 10.0.0.1', 'x-real-ip': '6.6.6.6', 'x-vercel-forwarded-for': '6.6.6.6' };
    expect(clientIp(headers)).toBe('10.0.0.1');
    expect(clientIp(new Headers(headers))).toBe('10.0.0.1');
  });
});
