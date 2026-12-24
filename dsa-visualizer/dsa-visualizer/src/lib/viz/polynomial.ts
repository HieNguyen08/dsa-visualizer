import { annotate } from './code';
import type { Parsed } from './input';
import type { BaseStep } from './tones';

export interface Term {
  coefficient: number;
  exponent: number;
}
/** Sorted by descending exponent, no zero coefficients, one term per exponent. */
export type Polynomial = Term[];
export type PolyOperation = 'multiply' | 'add' | 'evaluate';
export const POLY_OPERATIONS: Record<PolyOperation, string> = { multiply: 'Nhân P × Q', add: 'Cộng P + Q', evaluate: 'Tính P(x) bằng Horner' };

export const POLY_LIMITS = { length: 60, exponent: 12, coefficient: 999, terms: 6 };
export const POLY_SAMPLES = [
  { p: '2x^2 + 3x + 1', q: 'x + 2' },
  { p: 'x^2 + 1', q: 'x - 1' },
  { p: 'x^3 + x^2 + x + 1', q: 'x - 1' },
  { p: '2x^2 - 3x + 1', q: 'x^2 + x - 2' },
];

export interface PolyStep extends BaseStep {
  /** Highlighted term of each operand. */
  p?: number;
  q?: number;
  result: Polynomial;
  /** Exponent just written in the result. */
  changed?: number;
  /** Partial products so far (multiplication only): grid[i][j]. */
  grid?: (Term | null)[][];
  value?: number;
}

const fromMap = (map: Map<number, number>): Polynomial =>
  [...map].filter(([, c]) => c !== 0).map(([exponent, coefficient]) => ({ coefficient, exponent })).sort((a, b) => b.exponent - a.exponent);

export function parsePolynomial(input: string): Parsed<Polynomial> {
  const error = (message: string) => ({ ok: false as const, error: message });
  const text = input.replace(/[\s*]+/g, '').toLowerCase();
  if (!text) return error('Hãy nhập một đa thức.');
  if (text.length > POLY_LIMITS.length) return error(`Đa thức dài tối đa ${POLY_LIMITS.length} ký tự.`);
  const map = new Map<number, number>();
  const pattern = /([+-]?)(?:(\d+)?(x)(?:\^(\d+))?|(\d+))/y;
  while (pattern.lastIndex < text.length) {
    const at = pattern.lastIndex;
    const match = pattern.exec(text);
    if (!match || (at > 0 && !match[1])) return error(`Không hiểu được "${text.slice(at)}". Ví dụ đúng: 2x^2 - 3x + 1.`);
    const [, sign, factor, x, power, constant] = match;
    const coefficient = (sign === '-' ? -1 : 1) * Number(constant ?? factor ?? 1);
    const exponent = x ? Number(power ?? 1) : 0;
    if (Math.abs(coefficient) > POLY_LIMITS.coefficient) return error(`Hệ số tối đa là ${POLY_LIMITS.coefficient}.`);
    if (exponent > POLY_LIMITS.exponent) return error(`Số mũ tối đa là ${POLY_LIMITS.exponent}.`);
    map.set(exponent, (map.get(exponent) ?? 0) + coefficient);
  }
  const value = fromMap(map);
  if (value.length > POLY_LIMITS.terms) return error(`Tối đa ${POLY_LIMITS.terms} hạng tử.`);
  return { ok: true, value };
}

const superscript = (n: number) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);

export function formatTerm({ coefficient, exponent }: Term): string {
  if (exponent === 0) return String(coefficient);
  const factor = coefficient === 1 ? '' : coefficient === -1 ? '-' : String(coefficient);
  return `${factor}x${exponent > 1 ? superscript(exponent) : ''}`;
}

export const formatPolynomial = (p: Polynomial): string =>
  p.map((t, i) => (i === 0 ? formatTerm(t) : `${t.coefficient < 0 ? '-' : '+'} ${formatTerm({ ...t, coefficient: Math.abs(t.coefficient) })}`)).join(' ') || '0';

const wrap = (n: number) => (n < 0 ? `(${n})` : String(n));

export function multiplySteps(p: Polynomial, q: Polynomial): PolyStep[] {
  const map = new Map<number, number>();
  const grid: (Term | null)[][] = p.map(() => q.map(() => null));
  const copy = () => grid.map((row) => [...row]);
  const steps: PolyStep[] = [{ at: 'start', result: [], grid: copy(), text: `Nhân từng hạng tử của P với từng hạng tử của Q: ${p.length} × ${q.length} = ${p.length * q.length} tích.` }];
  p.forEach((a, i) =>
    q.forEach((b, j) => {
      const exponent = a.exponent + b.exponent;
      const product = { coefficient: a.coefficient * b.coefficient, exponent };
      const before = map.get(exponent) ?? 0;
      const total = before + product.coefficient;
      map.set(exponent, total);
      grid[i][j] = product;
      const merge = before ? ` Đã có ${formatTerm({ coefficient: before, exponent })}, cộng lại thành ${total === 0 ? '0 (triệt tiêu)' : formatTerm({ coefficient: total, exponent })}.` : '';
      steps.push({ at: 'multiply', p: i, q: j, result: fromMap(map), changed: exponent, grid: copy(), text: `${formatTerm(a)} × ${formatTerm(b)} = ${formatTerm(product)}: nhân hệ số ${wrap(a.coefficient)}·${wrap(b.coefficient)}, cộng số mũ ${a.exponent} + ${b.exponent}.${merge}` });
    }),
  );
  const result = fromMap(map);
  steps.push({ at: 'done', result, grid: copy(), text: `P × Q = ${formatPolynomial(result)}.` });
  return steps;
}

export function addSteps(p: Polynomial, q: Polynomial): PolyStep[] {
  const map = new Map<number, number>();
  const steps: PolyStep[] = [{ at: 'start', result: [], text: 'Hai đa thức đã sắp theo số mũ giảm dần, dùng hai con trỏ để trộn.' }];
  let i = 0;
  let j = 0;
  while (i < p.length || j < q.length) {
    const a = p[i];
    const b = q[j];
    const exponent = Math.max(a?.exponent ?? -1, b?.exponent ?? -1);
    const useP = a?.exponent === exponent;
    const useQ = b?.exponent === exponent;
    const sum = (useP ? a.coefficient : 0) + (useQ ? b.coefficient : 0);
    map.set(exponent, sum);
    const text =
      useP && useQ
        ? `Cùng số mũ ${exponent}: ${wrap(a.coefficient)} + ${wrap(b.coefficient)} = ${sum}${sum === 0 ? ', hạng tử triệt tiêu' : ''}.`
        : `Số mũ ${exponent} chỉ có trong ${useP ? 'P' : 'Q'}, chép ${formatTerm(useP ? a : b)} sang kết quả.`;
    steps.push({ at: useP && useQ ? 'both' : useP ? 'left' : 'right', p: useP ? i : undefined, q: useQ ? j : undefined, result: fromMap(map), changed: exponent, text });
    if (useP) i++;
    if (useQ) j++;
  }
  const result = fromMap(map);
  steps.push({ at: 'done', result, text: `P + Q = ${formatPolynomial(result)}.` });
  return steps;
}

export function hornerSteps(p: Polynomial, x: number): PolyStep[] {
  const degree = p[0]?.exponent ?? 0;
  const steps: PolyStep[] = [{ at: 'start', result: p, value: 0, text: `Viết P(x) dưới dạng lồng nhau để chỉ cần ${degree} phép nhân, không phải tính riêng từng lũy thừa. Bắt đầu với b = 0.` }];
  let value = 0;
  for (let exponent = degree; exponent >= 0; exponent--) {
    const index = p.findIndex((t) => t.exponent === exponent);
    const coefficient = p[index]?.coefficient ?? 0;
    const next = value * x + coefficient;
    steps.push({ at: 'horner', p: index < 0 ? undefined : index, result: p, changed: exponent, value: next, text: `Hệ số của x${superscript(exponent)} là ${coefficient}: b = ${wrap(value)}·${wrap(x)} + ${wrap(coefficient)} = ${next}.` });
    value = next;
  }
  steps.push({ at: 'done', result: p, value, text: `P(${x}) = ${value}.` });
  return steps;
}

export const POLY_CODE: Record<PolyOperation, ReturnType<typeof annotate>> = {
  multiply: annotate({
    javascript: `
// Đa thức lưu dạng Map: số mũ -> hệ số
function multiply(p, q) {
  const result = new Map(); @@start
  for (const [e1, c1] of p) {
    for (const [e2, c2] of q) {
      const e = e1 + e2;
      result.set(e, (result.get(e) ?? 0) + c1 * c2); @@multiply
    }
  }
  return result; @@done
}`,
    python: `
# Đa thức lưu dạng dict: số mũ -> hệ số
def multiply(p, q):
    result = {} @@start
    for e1, c1 in p.items():
        for e2, c2 in q.items():
            result[e1 + e2] = result.get(e1 + e2, 0) + c1 * c2 @@multiply
    return result @@done`,
  }),
  add: annotate({
    javascript: `
function add(p, q) {
  const result = []; @@start
  let i = 0, j = 0;
  while (i < p.length || j < q.length) {
    if (j >= q.length || (i < p.length && p[i].exp > q[j].exp)) {
      result.push(p[i++]); @@left
    } else if (i >= p.length || q[j].exp > p[i].exp) {
      result.push(q[j++]); @@right
    } else {
      const coef = p[i].coef + q[j].coef; @@both
      if (coef !== 0) result.push({ coef, exp: p[i].exp });
      i++; j++;
    }
  }
  return result; @@done
}`,
    python: `
def add(p, q):
    result, i, j = [], 0, 0 @@start
    while i < len(p) or j < len(q):
        if j >= len(q) or (i < len(p) and p[i][1] > q[j][1]):
            result.append(p[i]) @@left
            i += 1
        elif i >= len(p) or q[j][1] > p[i][1]:
            result.append(q[j]) @@right
            j += 1
        else:
            coef = p[i][0] + q[j][0] @@both
            if coef:
                result.append((coef, p[i][1]))
            i, j = i + 1, j + 1
    return result @@done`,
  }),
  evaluate: annotate({
    javascript: `
// coefficients[k] là hệ số của x^k
function horner(coefficients, x) {
  let b = 0; @@start
  for (let k = coefficients.length - 1; k >= 0; k--) {
    b = b * x + coefficients[k]; @@horner
  }
  return b; @@done
}`,
    python: `
# coefficients[k] là hệ số của x^k
def horner(coefficients, x):
    b = 0 @@start
    for c in reversed(coefficients):
        b = b * x + c @@horner
    return b @@done`,
  }),
};
