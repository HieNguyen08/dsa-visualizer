import 'server-only';
import { prisma } from '@/lib/prisma';

export interface RateLimitResult {
  ok: boolean;
  retryAfterSeconds: number;
}

/** Atomic fixed-window limiter backed by Postgres, so it holds across instances. */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  const now = new Date();
  // Bound as text: the column has no time zone, so a bound Date would be shifted by the
  // database session's time zone.
  const nowText = now.toISOString();
  const resetAtText = new Date(now.getTime() + windowSeconds * 1000).toISOString();
  const [row] = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "rate_limits" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAtText}::timestamp)
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "rate_limits"."resetAt" <= ${nowText}::timestamp THEN 1 ELSE "rate_limits"."count" + 1 END,
      "resetAt" = CASE WHEN "rate_limits"."resetAt" <= ${nowText}::timestamp THEN ${resetAtText}::timestamp ELSE "rate_limits"."resetAt" END
    RETURNING "count", "resetAt"`;

  // Opportunistic cleanup keeps the table small without a cron job.
  if (Math.random() < 0.01) {
    await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: now } } }).catch(() => undefined);
  }
  return {
    ok: row.count <= limit,
    retryAfterSeconds: Math.max(1, Math.ceil((row.resetAt.getTime() - now.getTime()) / 1000)),
  };
}

type HeaderSource = Headers | Record<string, string | string[] | undefined> | undefined;

/**
 * Best-effort client address. Only the last X-Forwarded-For entry is written by the
 * nearest proxy (Next fills it from the socket when there is none); everything to its
 * left, and any vendor header outside that vendor's platform, is client-controlled.
 */
export function clientIp(headers: HeaderSource): string {
  const get = (name: string) => {
    const value = headers instanceof Headers ? headers.get(name) : headers?.[name];
    return Array.isArray(value) ? value.join(',') : value;
  };
  const ip =
    (process.env.VERCEL && get('x-vercel-forwarded-for')?.split(',')[0].trim()) ||
    get('x-forwarded-for')?.split(',').at(-1)?.trim() ||
    get('x-real-ip')?.trim() ||
    'unknown';
  return ip.slice(0, 64);
}
