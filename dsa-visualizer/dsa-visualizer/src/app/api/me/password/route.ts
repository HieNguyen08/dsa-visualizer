import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { ApiError, enforceRateLimit, noContent, parseBody, requireUser, route } from '@/lib/server/api';
import { BCRYPT_ROUNDS } from '@/lib/server/users';
import { changePasswordSchema } from '@/lib/validations';

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  await enforceRateLimit(`password:${user.id}`, 10, 15 * 60);
  const { currentPassword, newPassword } = await parseBody(request, changePasswordSchema);

  if (!user.password) throw new ApiError(400, 'Tài khoản này đăng nhập qua Google hoặc GitHub nên không có mật khẩu');
  // 400, not 401: the session is fine and the client must not treat this as signed out.
  if (!(await bcrypt.compare(currentPassword, user.password))) throw new ApiError(400, 'Mật khẩu hiện tại không đúng');
  if (currentPassword === newPassword) throw new ApiError(400, 'Mật khẩu mới phải khác mật khẩu hiện tại');

  const { count } = await prisma.user.updateMany({
    // Matching the version means a concurrent change or deactivation wins over this one.
    where: { id: user.id, sessionVersion: user.sessionVersion, isActive: true },
    data: { password: await bcrypt.hash(newPassword, BCRYPT_ROUNDS), sessionVersion: { increment: 1 } },
  });
  if (count === 0) throw new ApiError(409, 'Tài khoản vừa được thay đổi, vui lòng đăng nhập lại');
  return noContent();
});
