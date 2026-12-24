import { annotate } from './code';
import type { OperationResult } from './operations';
import type { BaseStep, Tone } from './tones';

export const TABLE_SIZES = [7, 11, 17] as const;
export const MAX_ENTRIES = 24;
export const HASH_FUNCTIONS = { division: 'Phép chia', multiplication: 'Phép nhân' } as const;
export const STRATEGIES = { chaining: 'Móc nối (chaining)', linear: 'Dò tuyến tính', quadratic: 'Dò bậc hai' } as const;
export type HashFunction = keyof typeof HASH_FUNCTIONS;
export type Strategy = keyof typeof STRATEGIES;

export interface Entry {
  key: string;
  value: string;
}
export interface Slot {
  /** At most one entry when probing. */
  entries: Entry[];
  /** Deleted marker: a probe sequence must continue past it. */
  tombstone: boolean;
}
export interface HashState {
  slots: Slot[];
  hash: HashFunction;
  strategy: Strategy;
}
export interface HashStep extends BaseStep {
  slots: Slot[];
  tones: Record<number, Tone>;
  activeKey?: string;
  /** Slots probed so far, in order. */
  probes: number[];
}
type Result = OperationResult<HashState, HashStep>;

const A = (Math.sqrt(5) - 1) / 2;
export const keySum = (key: string) => [...key].reduce((sum, ch) => sum + ch.codePointAt(0)!, 0);

export function hashOf(key: string, size: number, fn: HashFunction): number {
  const k = keySum(key);
  return fn === 'division' ? k % size : Math.floor(size * ((k * A) % 1));
}

function explainHash(key: string, size: number, fn: HashFunction): string {
  const k = keySum(key);
  const h = hashOf(key, size, fn);
  return fn === 'division' ? `Tổng mã ký tự của "${key}" là ${k}. h = ${k} mod ${size} = ${h}.` : `Tổng mã ký tự của "${key}" là ${k}. h = ⌊${size} × frac(${k} × 0,618)⌋ = ${h}.`;
}

const emptySlots = (size: number): Slot[] => Array.from({ length: size }, () => ({ entries: [], tombstone: false }));
export const entriesOf = (s: Pick<HashState, 'slots'>) => s.slots.flatMap((slot) => slot.entries);
export const loadFactor = (s: Pick<HashState, 'slots'>) => entriesOf(s).length / s.slots.length;

export const createTable = (size: number = TABLE_SIZES[0], hash: HashFunction = 'division', strategy: Strategy = 'chaining'): HashState => ({ slots: emptySlots(size), hash, strategy });

export const describeTable = (s: HashState): HashStep => ({
  slots: s.slots,
  tones: {},
  probes: [],
  text: `Bảng ${s.slots.length} ô, ${entriesOf(s).length} phần tử, hệ số tải ${loadFactor(s).toFixed(2).replace('.', ',')}.`,
});

const probeAt = (home: number, i: number, s: HashState) => (home + (s.strategy === 'quadratic' ? i * i : i)) % s.slots.length;
const replaceSlot = (slots: Slot[], index: number, slot: Slot) => slots.map((old, i) => (i === index ? slot : old));

/** Walks the probe sequence. `free` is the first reusable slot, `found` the slot holding the key. */
function probe(s: HashState, key: string, steps: HashStep[]) {
  const home = hashOf(key, s.slots.length, s.hash);
  const probes: number[] = [];
  let free = -1;
  for (let i = 0; i < s.slots.length; i++) {
    const index = probeAt(home, i, s);
    const slot = s.slots[index];
    if (!probes.includes(index)) probes.push(index);
    const entry = slot.entries[0];
    const where = i === 0 ? `Ô ${index}` : `Lần dò ${i}: (${home} + ${s.strategy === 'quadratic' ? `${i}²` : i}) mod ${s.slots.length} = ô ${index}`;
    const add = (tone: Tone, text: string) => steps.push({ slots: s.slots, tones: { [index]: tone }, probes: [...probes], activeKey: entry?.key, at: 'probe', text: `${where} ${text}` });
    if (entry?.key === key) {
      add('done', `chứa đúng khóa "${key}".`);
      return { found: index, free, probes };
    }
    if (entry) add('compare', `đang chứa "${entry.key}", xung đột. Dò tiếp.`);
    else if (slot.tombstone) {
      if (free < 0) free = index;
      add('muted', 'là ô đã xóa. Khóa có thể nằm phía sau nên vẫn phải dò tiếp.');
    } else {
      add('active', 'trống nên khóa không có trong bảng.');
      return { found: -1, free: free < 0 ? index : free, probes };
    }
  }
  return { found: -1, free, probes };
}

export function insertEntry(s: HashState, key: string, value: string): Result {
  const size = s.slots.length;
  const home = hashOf(key, size, s.hash);
  const steps: HashStep[] = [{ slots: s.slots, tones: { [home]: 'active' }, probes: [home], at: 'hash', text: explainHash(key, size, s.hash) }];
  const finish = (ok: boolean, summary: string, text: string, slots = s.slots, index = home, probes = [home]): Result => {
    steps.push({ slots, tones: ok ? { [index]: 'done' } : {}, probes, activeKey: key, at: ok ? 'store' : 'full', text });
    return { kind: 'insert', ok, summary, state: { ...s, slots }, steps };
  };

  if (s.strategy === 'chaining') {
    const { entries } = s.slots[home];
    const existing = entries.some((e) => e.key === key);
    if (!existing && entriesOf(s).length >= MAX_ENTRIES) return finish(false, `Chèn "${key}": bảng đầy`, `Mô phỏng giới hạn ${MAX_ENTRIES} phần tử. Hãy xóa bớt.`);
    const next = existing ? entries.map((e) => (e.key === key ? { key, value } : e)) : [...entries, { key, value }];
    const text = existing ? `Khóa "${key}" đã có trong ô ${home}, cập nhật giá trị.` : entries.length ? `Xung đột: ô ${home} đã có ${entries.length} phần tử, nối thêm vào cuối danh sách.` : `Ô ${home} trống, lưu trực tiếp.`;
    return finish(true, `${existing ? 'Cập nhật' : 'Chèn'} "${key}" tại ô ${home}`, text, replaceSlot(s.slots, home, { entries: next, tombstone: false }));
  }

  const { found, free, probes } = probe(s, key, steps);
  const index = found >= 0 ? found : free;
  if (index < 0) {
    const full = entriesOf(s).length === size;
    return finish(false, `Chèn "${key}": không còn ô phù hợp`, full ? 'Bảng đã đầy. Hãy tăng kích thước bảng.' : 'Dò bậc hai không ghé qua hết mọi ô nên thất bại dù bảng còn chỗ. Hãy tăng kích thước bảng.', s.slots, home, probes);
  }
  const slots = replaceSlot(s.slots, index, { entries: [{ key, value }], tombstone: false });
  return finish(true, `${found >= 0 ? 'Cập nhật' : 'Chèn'} "${key}" tại ô ${index}`, found >= 0 ? `Cập nhật giá trị của "${key}" tại ô ${index}.` : `Lưu "${key}" vào ô ${index} sau ${probes.length} lần dò.`, slots, index, probes);
}

function locate(s: HashState, key: string) {
  const home = hashOf(key, s.slots.length, s.hash);
  const steps: HashStep[] = [{ slots: s.slots, tones: { [home]: 'active' }, probes: [home], at: 'hash', text: explainHash(key, s.slots.length, s.hash) }];
  if (s.strategy !== 'chaining') return { index: probe(s, key, steps).found, steps };
  let found = false;
  for (const entry of s.slots[home].entries) {
    found = entry.key === key;
    steps.push({ slots: s.slots, tones: { [home]: found ? 'done' : 'compare' }, probes: [home], activeKey: entry.key, at: 'probe', text: found ? `So sánh với "${entry.key}": trùng khóa.` : `So sánh với "${entry.key}": khác khóa, đi tiếp trong danh sách.` });
    if (found) break;
  }
  return { index: found ? home : -1, steps };
}

export function findEntry(s: HashState, key: string): Result {
  const { index, steps } = locate(s, key);
  const entry = s.slots[index]?.entries.find((e) => e.key === key);
  const last = steps.at(-1)!;
  steps.push({ ...last, tones: entry ? { [index]: 'done' } : {}, at: entry ? 'hit' : 'miss', activeKey: entry?.key, text: entry ? `Tìm thấy "${key}" với giá trị "${entry.value}".` : `Không tìm thấy khóa "${key}".` });
  return { kind: 'search', ok: !!entry, summary: entry ? `Tìm "${key}": "${entry.value}"` : `Tìm "${key}": không có`, state: s, steps };
}

export function removeEntry(s: HashState, key: string): Result {
  const { index, steps } = locate(s, key);
  const last = steps.at(-1)!;
  if (index < 0) {
    steps.push({ ...last, tones: {}, at: 'miss', activeKey: undefined, text: `Không có khóa "${key}" để xóa.` });
    return { kind: 'delete', ok: false, summary: `Xóa "${key}": không có`, state: s, steps };
  }
  const probing = s.strategy !== 'chaining';
  const slots = replaceSlot(s.slots, index, { entries: s.slots[index].entries.filter((e) => e.key !== key), tombstone: probing });
  steps.push({ slots, tones: { [index]: 'swap' }, probes: last.probes, at: 'remove', text: `Đã xóa "${key}" khỏi ô ${index}.${probing ? ' Ô được đánh dấu "đã xóa" để các lần dò sau không dừng nhầm ở đây.' : ''}` });
  return { kind: 'delete', ok: true, summary: `Xóa "${key}" khỏi ô ${index}`, state: { ...s, slots }, steps };
}

/** Changing size, hash function or strategy moves every key, so all entries are inserted again. */
export function rehash(s: HashState, change: Partial<{ size: number; hash: HashFunction; strategy: Strategy }>): Result {
  const target = createTable(change.size ?? s.slots.length, change.hash ?? s.hash, change.strategy ?? s.strategy);
  const entries = entriesOf(s);
  let state = target;
  for (const { key, value } of entries) {
    const result = insertEntry(state, key, value);
    if (!result.ok) {
      return { kind: 'rehash', ok: false, summary: 'Băm lại thất bại', state: s, steps: [{ ...describeTable(s), text: `Không thể áp dụng: ${entries.length} phần tử không xếp vừa bảng ${target.slots.length} ô bằng ${STRATEGIES[target.strategy].toLowerCase()}. Giữ nguyên bảng cũ.` }] };
    }
    state = result.state;
  }
  return { kind: 'rehash', ok: true, summary: `Băm lại ${entries.length} phần tử`, state, steps: [{ ...describeTable(state), text: `Băm lại ${entries.length} phần tử vào bảng ${state.slots.length} ô. Vị trí của từng khóa phải được tính lại từ đầu.` }] };
}

export function clearTable(s: HashState): Result {
  const state = createTable(s.slots.length, s.hash, s.strategy);
  return { kind: 'clear', ok: true, summary: 'Xóa toàn bộ', state, steps: [describeTable(state)] };
}

export const HASH_CODE: Record<'chaining' | 'probing', ReturnType<typeof annotate>> = {
  chaining: annotate({
    javascript: `
function hash(key, m) {
  let sum = 0;
  for (const ch of key) sum += ch.codePointAt(0);
  return sum % m; @@hash
}

function find(table, key) {
  for (const entry of table[hash(key, table.length)]) {
    if (entry.key === key) return entry; @@probe
  }
  return null; @@miss
}

function insert(table, key, value) {
  const entry = find(table, key);
  if (entry) entry.value = value;
  else table[hash(key, table.length)].push({ key, value }); @@store
}`,
    python: `
def hash_of(key, m):
    return sum(map(ord, key)) % m @@hash

def find(table, key):
    for entry in table[hash_of(key, len(table))]:
        if entry[0] == key: @@probe
            return entry
    return None @@miss

def insert(table, key, value):
    entry = find(table, key)
    if entry:
        entry[1] = value
    else:
        table[hash_of(key, len(table))].append([key, value]) @@store`,
  }),
  probing: annotate({
    javascript: `
const DELETED = Symbol('deleted');

function insert(table, key, value) {
  const m = table.length, home = hash(key, m); @@hash
  let free = -1;
  for (let i = 0; i < m; i++) {
    const slot = (home + i) % m;  // dò bậc hai: home + i * i
    const entry = table[slot]; @@probe
    if (entry === DELETED) {
      if (free < 0) free = slot;
    } else if (!entry || entry.key === key) {
      if (entry || free < 0) free = slot;
      break;
    }
  }
  if (free < 0) return false; @@full
  table[free] = { key, value }; @@store
  return true;
}

function remove(table, slot) {
  table[slot] = DELETED;  // không được đặt null @@remove
}`,
    python: `
DELETED = object()

def insert(table, key, value):
    m, home = len(table), hash_of(key, len(table)) @@hash
    free = -1
    for i in range(m):
        slot = (home + i) % m  # dò bậc hai: home + i * i
        entry = table[slot] @@probe
        if entry is DELETED:
            if free < 0:
                free = slot
        elif entry is None or entry[0] == key:
            if entry or free < 0:
                free = slot
            break
    if free < 0: @@full
        return False
    table[free] = (key, value) @@store
    return True

def remove(table, slot):
    table[slot] = DELETED  # không được đặt None @@remove`,
  }),
};
