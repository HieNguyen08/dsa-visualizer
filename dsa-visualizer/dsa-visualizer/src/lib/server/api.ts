import 'server-only';
import { Prisma, type Role, type User } from '@prisma/client';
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

const NOT_FOUND = 'Không tìm thấy nội dung';
export const notFound = (message = NOT_FOUND) => new ApiError(404, message);
export const noContent = () => new Response(null, { status: 204 });

/** Wraps a route handler: maps known errors to JSON and never leaks internals. */
export function route<Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    const response = await handler(...args).catch(toErrorResponse);
    // Most responses depend on who is asking, so no cache may keep them.
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  };
}

function toErrorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return NextResponse.json({ message: error.message }, { status: error.status, headers: error.headers });
  }
  if (error instanceof ZodError) {
    const issues = error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    return NextResponse.json({ message: issues[0]?.message ?? 'Dữ liệu không hợp lệ', issues }, { status: 400 });
  }
  // The row, or one it points to, was deleted by a concurrent request.
  if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2025', 'P2003'].includes(error.code)) {
    return NextResponse.json({ message: NOT_FOUND }, { status: 404 });
  }
  console.error('Unhandled API error', error);
  return NextResponse.json({ message: 'Lỗi máy chủ, vui lòng thử lại sau' }, { status: 500 });
}

const MAX_BODY_BYTES = 100_000;

/** Reads the body with a hard cap; Content-Length is absent on chunked requests and may lie. */
async function readText(request: Request, maxBytes: number): Promise<string> {
  const tooLarge = () => new ApiError(413, 'Nội dung gửi lên quá lớn');
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) throw tooLarge();
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      void reader.cancel().catch(() => undefined);
      throw tooLarge();
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** Postgres text cannot hold NUL, so it would surface as a 500 further down. */
function rejectNul(_key: string, value: unknown) {
  if (typeof value === 'string' && value.includes('\0')) throw new ApiError(400, 'Dữ liệu chứa ký tự không hợp lệ');
  return value;
}

export async function parseBody<T>(request: Request, schema: ZodType<T>, maxBytes = MAX_BODY_BYTES): Promise<T> {
  // Requiring JSON forces a CORS preflight, which blocks cross-site form posts.
  const mediaType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    throw new ApiError(415, 'Yêu cầu phải có Content-Type application/json');
  }
  const text = await readText(request, maxBytes);
  let json: unknown;
  try {
    json = JSON.parse(text, rejectNul);
  } catch (error) {
    throw error instanceof ApiError ? error : new ApiError(400, 'JSON không hợp lệ');
  }
  return schema.parse(json);
}

export function parseQuery<T>(request: Request, schema: ZodType<T>): T {
  const params = [...new URL(request.url).searchParams];
  params.forEach(([key, value]) => rejectNul(key, value));
  return schema.parse(Object.fromEntries(params));
}

export interface IdContext {
  params: Promise<{ id: string }>;
}

/** Reads the `[id]` segment; anything that cannot be one of our ids is a 404. */
export async function idParam({ params }: IdContext): Promise<string> {
  const { id } = await params;
  if (!/^[\w-]{1,60}$/.test(id)) throw notFound();
  return id;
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
