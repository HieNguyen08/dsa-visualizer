import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ApiError, enforceRateLimit, parseBody, route } from '@/lib/server/api';
import { clientIp } from '@/lib/server/rate-limit';
import { BCRYPT_ROUNDS, findUsersByEmail, usernameTaken } from '@/lib/server/users';
import { registerSchema } from '@/lib/validations';

export const POST = route(async (request: Request) => {
  await enforceRateLimit(`register:${clientIp(request.headers)}`, 30, 60 * 60);
  const { name, username, email, password } = await parseBody(request, registerSchema);

  if ((await findUsersByEmail(email)).length > 0) throw new ApiError(409, 'Email này đã được sử dụng');
  if (await usernameTaken(username)) throw new ApiError(409, 'Tên người dùng này đã được sử dụng');

  try {
    await prisma.user.create({
      data: { name, username, email, password: await bcrypt.hash(password, BCRYPT_ROUNDS) },
    });
  } catch (error) {
    // Lost a race with another registration after the checks above.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ApiError(409, 'Email hoặc tên người dùng đã được sử dụng');
    }
    throw error;
  }
  return NextResponse.json({ message: 'Đăng ký thành công' }, { status: 201 });
});
