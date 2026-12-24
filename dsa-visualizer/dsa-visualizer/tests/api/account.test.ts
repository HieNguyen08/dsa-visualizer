import bcrypt from 'bcryptjs';
import { expect, it, vi } from 'vitest';
import { GET as listFeedback } from '@/app/api/admin/feedback/route';
import { PATCH as patchFeedback } from '@/app/api/admin/feedback/[id]/route';
import { GET as getStats } from '@/app/api/admin/stats/route';
import { PATCH as patchUser } from '@/app/api/admin/users/[id]/route';
import { GET as listUsers } from '@/app/api/admin/users/route';
import { POST as register } from '@/app/api/auth/register/route';
import { POST as sendFeedback } from '@/app/api/feedback/route';
import { DELETE as deleteMe, GET as getMe, PATCH as patchMe } from '@/app/api/me/route';
import { POST as changePassword } from '@/app/api/me/password/route';
import type { AdminStatsDto, AdminUserDto, Page } from '@/lib/api-types';
import { prisma } from '@/lib/prisma';
import { createUser, describeDb } from '../helpers/db';
import { request, withId } from '../helpers/http';
import { signInAs } from '../helpers/session';

vi.mock('next-auth', async () => ({ getServerSession: (await import('../helpers/session')).getServerSession }));

const signUp = { name: 'Người học', username: 'Learner_1', email: 'Learner@Example.com', password: 'mat-khau-dai' };

describeDb('registration', () => {
  it('stores a normalised user and returns no account data', async () => {
    const response = await register(request('POST', '/', { ...signUp, role: 'ADMIN' }));
    expect(response.status).toBe(201);
    expect(Object.keys(await response.json())).toEqual(['message']);
    const user = await prisma.user.findFirstOrThrow();
    expect(user).toMatchObject({ email: 'learner@example.com', username: 'learner_1', role: 'USER' });
    expect(await bcrypt.compare(signUp.password, user.password!)).toBe(true);
  });

  it('reports duplicates regardless of case, including races', async () => {
    await createUser({ email: 'Learner@Example.com' });
    await createUser({ username: 'TakenName' });
    expect((await register(request('POST', '/', signUp))).status).toBe(409);
    expect((await register(request('POST', '/', { ...signUp, email: 'x@example.com', username: 'takenname' }))).status).toBe(409);

    const race = { ...signUp, email: 'race@example.com', username: 'racer' };
    const statuses = await Promise.all([1, 2, 3].map(async () => (await register(request('POST', '/', race))).status));
    expect(statuses.sort()).toEqual([201, 409, 409]);
  });

  it('is limited per address', async () => {
    const send = (ip: string) => register(request('POST', '/', {}, { 'x-forwarded-for': `spoofed, ${ip}` }));
    for (let i = 0; i < 30; i++) expect((await send('10.0.0.1')).status).toBe(400);
    expect((await send('10.0.0.1')).status).toBe(429);
    expect((await send('10.0.0.2')).status).toBe(400);
  });
});

describeDb('own account', () => {
  it('returns and updates only the safe profile fields', async () => {
    const user = await createUser();
    signInAs(user);
    const response = await patchMe(request('PATCH', '/', { bio: 'Xin chào', role: 'ADMIN', email: 'x@example.com' }));
    const me = await response.json();
    expect(me).toMatchObject({ bio: 'Xin chào', role: 'USER', email: user.email, hasPassword: true });
    expect(me).not.toHaveProperty('password');
    expect(me).not.toHaveProperty('sessionVersion');
  });

  it('revokes every session when the password changes', async () => {
    const user = await createUser({ password: await bcrypt.hash('old password', 4) });
    signInAs(user);
    const change = (currentPassword: string) =>
      changePassword(request('POST', '/', { currentPassword, newPassword: 'new password' }));
    expect((await change('wrong')).status).toBe(400);
    expect((await getMe()).status).toBe(200);
    expect((await change('old password')).status).toBe(204);
    expect((await getMe()).status).toBe(401);
    signInAs(await prisma.user.findUniqueOrThrow({ where: { id: user.id } }));
    expect((await getMe()).status).toBe(200);
  });

  it('refuses a password change for OAuth-only users', async () => {
    signInAs(await createUser({ password: null }));
    const response = await changePassword(request('POST', '/', { currentPassword: 'x', newPassword: 'new password' }));
    expect(response.status).toBe(400);
  });

  it('deletes the account only with the matching username', async () => {
    const user = await createUser();
    signInAs(user);
    expect((await deleteMe(request('DELETE', '/', { confirmUsername: 'other' }))).status).toBe(400);
    expect((await deleteMe(request('DELETE', '/', { confirmUsername: user.username }))).status).toBe(204);
    expect((await getMe()).status).toBe(401);
  });

  it('keeps the last active admin', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    await createUser({ role: 'ADMIN', isActive: false });
    signInAs(admin);
    const remove = () => deleteMe(request('DELETE', '/', { confirmUsername: admin.username }));
    expect((await remove()).status).toBe(409);
    await createUser({ role: 'ADMIN' });
    expect((await remove()).status).toBe(204);
  });
});

describeDb('admin API', () => {
  it('rejects everyone but active admins, using the current role', async () => {
    const calls = (id: string) => [
      getStats(),
      listUsers(request('GET', '/')),
      listFeedback(request('GET', '/')),
      patchUser(request('PATCH', '/', { role: 'ADMIN' }), withId(id)),
      patchFeedback(request('PATCH', '/', { status: 'RESOLVED' }), withId(id)),
    ];
    const statuses = async (id: string) => (await Promise.all(calls(id))).map((r) => r.status);
    const target = await createUser();
    signInAs(null);
    expect(await statuses(target.id)).toEqual(Array(5).fill(401));
    signInAs(await createUser({ role: 'TEACHER' }));
    expect(await statuses(target.id)).toEqual(Array(5).fill(403));

    const demoted = await createUser({ role: 'ADMIN' });
    signInAs(demoted);
    await prisma.user.update({ where: { id: demoted.id }, data: { role: 'USER' } });
    expect(await statuses(target.id)).toEqual(Array(5).fill(403));
    expect((await prisma.user.findUniqueOrThrow({ where: { id: target.id } })).role).toBe('USER');
  });

  it('updates others with an audit trail, never itself', async () => {
    const [admin, user] = [await createUser({ role: 'ADMIN' }), await createUser()];
    signInAs(admin);
    expect((await patchUser(request('PATCH', '/', { role: 'USER' }), withId(admin.id))).status).toBe(400);
    expect((await patchUser(request('PATCH', '/', { role: 'USER' }), withId('missing'))).status).toBe(404);

    const updated: AdminUserDto = await (await patchUser(request('PATCH', '/', { isActive: false }), withId(user.id))).json();
    expect(updated).toMatchObject({ isActive: false, role: 'USER' });
    expect(updated).not.toHaveProperty('password');
    expect(await prisma.auditLog.findMany()).toMatchObject([{ actorId: admin.id, action: 'user.update', targetId: user.id }]);

    // Reactivation must not bring the old session back.
    await patchUser(request('PATCH', '/', { isActive: true }), withId(user.id));
    signInAs(user);
    expect((await getMe()).status).toBe(401);
  });

  it('never ends up without an admin when two demote each other', async () => {
    const [a, b] = [await createUser({ role: 'ADMIN' }), await createUser({ role: 'ADMIN' })];
    // Both requests authenticate before either changes anything.
    const { updateUser } = await import('@/lib/server/admin');
    const results = await Promise.allSettled([updateUser(a, b.id, { role: 'USER' }), updateUser(b, a.id, { role: 'USER' })]);
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(await prisma.user.count({ where: { role: 'ADMIN', isActive: true } })).toBe(1);
  });

  it('searches and pages users', async () => {
    const createdAt = new Date();
    for (let i = 0; i < 25; i++) await createUser({ createdAt, name: 'Nhóm A' });
    signInAs(await createUser({ role: 'ADMIN', name: 'Quản trị', username: 'under_score' }));
    const page = async (query: string): Promise<Page<AdminUserDto>> => (await listUsers(request('GET', `/?${query}`))).json();
    const first = await page(`q=${encodeURIComponent('nhóm')}`);
    const second = await page(`q=${encodeURIComponent('nhóm')}&cursor=${first.nextCursor}`);
    expect([first.items.length, second.items.length, second.nextCursor]).toEqual([20, 5, null]);
    expect(new Set([...first.items, ...second.items].map((u) => u.id)).size).toBe(25);
    expect((await page('q=_')).items.map((u) => u.username)).toEqual(['under_score']);
  });

  it('handles feedback and reports real statistics', async () => {
    const [admin, user] = [await createUser({ role: 'ADMIN' }), await createUser()];
    signInAs(user);
    const sent = await sendFeedback(request('POST', '/', { title: 'Góp ý nhỏ', content: 'Nội dung góp ý' }));
    expect(sent.status).toBe(201);
    const { id } = await sent.json();
    signInAs(admin);
    const stats = async (): Promise<AdminStatsDto> => (await getStats()).json();
    expect(await stats()).toMatchObject({ totalUsers: 2, activeUsers7d: 0, openFeedback: 1, popularAlgorithms: [] });
    expect((await stats()).dailyActiveUsers).toHaveLength(14);
    const updated = await patchFeedback(request('PATCH', '/', { status: 'RESOLVED' }), withId(id));
    expect(await updated.json()).toMatchObject({ status: 'RESOLVED', priority: 'MEDIUM', author: { id: user.id } });
    expect((await stats()).openFeedback).toBe(0);
  });
});
