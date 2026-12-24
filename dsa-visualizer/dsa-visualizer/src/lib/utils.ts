import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const SITE_URL = process.env.NEXTAUTH_URL ?? 'http://localhost:3000';

/**
 * Where to send someone after signing in. Accepts same-origin targets only and
 * returns a path, so a crafted ?callbackUrl= cannot lead to another site.
 */
export function safeCallbackUrl(value: unknown, fallback = '/dashboard'): string {
  if (typeof value !== 'string' || /[\\\u0000-\u001f]/.test(value)) return fallback;
  let url: URL;
  try {
    url = new URL(value, SITE_URL);
  } catch {
    return fallback;
  }
  const path = url.pathname + url.search + url.hash;
  // `/.//evil.example` is same-origin but resolves to the path `//evil.example`.
  const isSafe = url.origin === new URL(SITE_URL).origin && !path.startsWith('//') && !path.startsWith('/auth/');
  return isSafe ? path : fallback;
}
