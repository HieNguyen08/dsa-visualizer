import { describe, expect, it } from 'vitest';
import { safeCallbackUrl, SITE_URL } from '@/lib/utils';

describe('safeCallbackUrl', () => {
  it.each([
    ['/profile', '/profile'],
    ['/visualizer?category=tree#x', '/visualizer?category=tree#x'],
    [`${SITE_URL}/admin`, '/admin'],
  ])('keeps %s', (input, expected) => expect(safeCallbackUrl(input)).toBe(expected));

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '\\\\evil.example',
    '/\t/evil.example',
    '/.//evil.example',
    `${SITE_URL}//evil.example`,
    `${SITE_URL}@evil.example`,
    'javascript:alert(1)',
    'data:text/html,x',
    '/auth/signin',
    ['/profile'],
    undefined,
  ])('falls back for %j', (input) => expect(safeCallbackUrl(input)).toBe('/dashboard'));
});
