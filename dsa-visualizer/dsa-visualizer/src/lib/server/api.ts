import 'server-only';
import type { Role, User } from '@prisma/client';
import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { ZodError, type ZodType } from 'zod';
import { prisma } from '@/lib/prisma';
import { authOptions } from './auth';
import { rateLimit } from './rate-limit';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly headers?: Record<string, string>,
  ) {
    super(message);
  }
}

/** Wraps a route handler: maps known errors to JSON and never leaks internals. */
export function route<Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json({ message: error.message }, { status: error.status, headers: error.headers });
      }
      if (error instanceof ZodError) {
        const issues = error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
        return NextResponse.json({ message: issues[0]?.message ?? 'Dữ liệu không hợp lệ', issues }, { status: 400 });
      }
      console.error('Unhandled API error', error);
      return NextResponse.json({ message: 'Lỗi máy chủ, vui lòng thử lại sau' }, { status: 500 });
    }
  };
}

const MAX_BODY_BYTES = 100_000;

export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  // Requiring JSON forces a CORS preflight, which blocks cross-site form posts.
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    throw new ApiError(415, 'Yêu cầu phải có Content-Type application/json');
  }
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    throw new ApiError(413, 'Nội dung gửi lên quá lớn');
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new ApiError(413, 'Nội dung gửi lên quá lớn');
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ApiError(400, 'JSON không hợp lệ');
  }
  return schema.parse(json);
}

export function parseQuery<T>(request: Request, schema: ZodType<T>): T {
  return schema.parse(Object.fromEntries(new URL(request.url).searchParams));
}

/** Current user from the database, so role changes, bans and revocations apply at once. */
export async function getCurrentUser(): Promise<User | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  return user?.isActive ? user : null;
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, 'Bạn cần đăng nhập');
  return user;
}

export async function requireRole(...roles: Role[]): Promise<User> {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw new ApiError(403, 'Bạn không có quyền thực hiện thao tác này');
  return user;
}

export async function enforceRateLimit(key: string, limit: number, windowSeconds: number) {
  const result = await rateLimit(key, limit, windowSeconds);
  if (!result.ok) {
    throw new ApiError(429, 'Bạn thao tác quá nhanh, vui lòng thử lại sau', {
      'Retry-After': String(result.retryAfterSeconds),
    });
  }
}
