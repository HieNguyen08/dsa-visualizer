/** `unordered`: ignore order of the outer list. `unordered-deep`: ignore it at every level. */
export type CompareMode = 'exact' | 'unordered' | 'unordered-deep';

/** Recursion follows `expected`, so a cyclic or huge `actual` cannot hang the page. */
export function matches(actual: unknown, expected: unknown, mode: CompareMode = 'exact'): boolean {
  if (typeof expected === 'number') return actual === expected || (Number.isNaN(expected) && Number.isNaN(actual));
  if (expected === null || typeof expected !== 'object') return actual === expected;
  if (typeof actual !== 'object' || actual === null) return false;

  if (Array.isArray(expected)) {
    if (!Array.isArray(actual) || actual.length !== expected.length) return false;
    const inner = mode === 'unordered-deep' ? mode : 'exact';
    if (mode === 'exact') return expected.every((e, i) => matches(actual[i], e));
    const remaining = [...expected];
    return Array.from(actual).every((a) => {
      const found = remaining.findIndex((e) => matches(a, e, inner));
      if (found >= 0) remaining.splice(found, 1);
      return found >= 0;
    });
  }

  if (Array.isArray(actual)) return false;
  const keys = Object.keys(expected);
  return (
    Object.keys(actual).length === keys.length &&
    keys.every((k) => Object.hasOwn(actual, k) && matches(Reflect.get(actual, k), Reflect.get(expected, k)))
  );
}

/** Short, readable form of a value for test output. */
export function formatValue(value: unknown, maxLength = 300): string {
  let budget = maxLength;
  const visit = (v: unknown, depth: number): string => {
    if (budget <= 0 || depth > 6) return '...';
    let text: string;
    if (typeof v === 'string') text = JSON.stringify(v.length > budget ? `${v.slice(0, budget)}...` : v);
    else if (v === null || typeof v !== 'object') text = String(v);
    else {
      const isArray = Array.isArray(v);
      const parts: string[] = [];
      for (const key of Object.keys(v)) {
        if (budget <= 0) {
          parts.push('...');
          break;
        }
        const child = visit(Reflect.get(v, key), depth + 1);
        parts.push(isArray ? child : `${key}: ${child}`);
      }
      return isArray ? `[${parts.join(', ')}]` : `{ ${parts.join(', ')} }`;
    }
    budget -= text.length + 2;
    return text;
  };
  const result = visit(value, 0);
  return Array.isArray(value) && result.includes('...') ? `${result} (${value.length} phần tử)` : result;
}
