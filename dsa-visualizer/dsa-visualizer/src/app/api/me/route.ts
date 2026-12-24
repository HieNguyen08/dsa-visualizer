import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ApiError, enforceRateLimit, noContent, parseBody, requireUser, route } from '@/lib/server/api';
import { lockAdminChanges, toMeDto } from '@/lib/server/users';
import { deleteAccountSchema, updateProfileSchema } from '@/lib/validations';

export const GET = route(async () => NextResponse.json(toMeDto(await requireUser())));

export const PATCH = route(async (request: Request) => {
  const user = await requireUser();
  await enforceRateLimit(`profile:${user.id}`, 30, 10 * 60);
  const data = await parseBody(request, updateProfileSchema);
  return NextResponse.json(toMeDto(await prisma.user.update({ where: { id: user.id }, data })));
});

export const DELETE = route(async (request: Request) => {
  const user = await requireUser();
  await enforceRateLimit(`profile:${user.id}`, 30, 10 * 60);
  const { confirmUsername } = await parseBody(request, deleteAccountSchema);
  if (confirmUsername !== user.username) throw new ApiError(400, 'Tên người dùng xác nhận không khớp');

  await prisma.$transaction(async (tx) => {
    await lockAdminChanges(tx);
    const otherAdmins = await tx.user.count({ where: { role: 'ADMIN', isActive: true, id: { not: user.id } } });
    const self = await tx.user.findUniqueOrThrow({ where: { id: user.id }, select: { role: true } });
    if (self.role === 'ADMIN' && otherAdmins === 0) {
      throw new ApiError(409, 'Bạn là quản trị viên duy nhất nên không thể xóa tài khoản này');
    }
    await tx.user.delete({ where: { id: user.id }, select: { id: true } });
  });
  return noContent();
});
