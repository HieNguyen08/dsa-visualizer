/** Deterministic PRNG (mulberry32) so a failing random case can be reproduced. */
export function rng(seed: number) {
  let s = seed;
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  return {
    int,
    array: (length: number, min: number, max: number) => Array.from({ length }, () => int(min, max)),
    pick: <T>(items: readonly T[]) => items[int(0, items.length - 1)],
    string: (length: number, alphabet: string) => Array.from({ length }, () => alphabet[int(0, alphabet.length - 1)]).join(''),
  };
}
