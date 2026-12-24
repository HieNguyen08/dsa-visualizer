export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

export function parseInteger(raw: string, { min, max, name = 'Giá trị' }: { min: number; max: number; name?: string }): Parsed<number> {
  const text = raw.trim();
  if (!text) return fail(`${name} không được để trống.`);
  if (!/^[+-]?\d+$/.test(text)) return fail(`${name} phải là số nguyên.`);
  const value = Number(text);
  if (value < min || value > max) return fail(`${name} phải nằm trong khoảng ${min} đến ${max}.`);
  return { ok: true, value };
}

/** Parses "5, 3 8" style lists. */
export function parseIntegerList(
  raw: string,
  { min, max, minLength, maxLength, name = 'Mỗi phần tử' }: { min: number; max: number; minLength: number; maxLength: number; name?: string },
): Parsed<number[]> {
  const parts = raw.split(/[\s,;]+/).filter(Boolean);
  if (parts.length < minLength) return fail(`Cần ít nhất ${minLength} số.`);
  if (parts.length > maxLength) return fail(`Tối đa ${maxLength} số, bạn đã nhập ${parts.length}.`);
  const values: number[] = [];
  for (const part of parts) {
    const parsed = parseInteger(part, { min, max, name });
    if (!parsed.ok) return fail(`"${part}": ${parsed.error}`);
    values.push(parsed.value);
  }
  return { ok: true, value: values };
}

export const randomInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
export const randomArray = (length: number, min: number, max: number) => Array.from({ length }, () => randomInt(min, max));
