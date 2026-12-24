/** Deterministic PRNG (mulberry32) so failures can be reproduced. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const int = (random: () => number, min: number, max: number) => min + Math.floor(random() * (max - min + 1));

export const word = (random: () => number, length: number, alphabet = 'ab') =>
  Array.from({ length }, () => alphabet[int(random, 0, alphabet.length - 1)]).join('');

export const last = <T>(items: T[]): T => items[items.length - 1];

export const occurrences = (text: string, pattern: string) =>
  Array.from({ length: Math.max(0, text.length - pattern.length + 1) }, (_, i) => i).filter((i) => text.startsWith(pattern, i));

/** Recursively freezes so a later step mutating an earlier snapshot throws. */
export function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}
