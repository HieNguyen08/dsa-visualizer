export interface LruEntry {
  key: string;
  value: string;
}

export interface LruState {
  capacity: number;
  /** Most recently used first. */
  entries: LruEntry[];
  gets: number;
  hits: number;
  evictions: number;
}

export interface LruStep {
  description: string;
  op: 'init' | 'get' | 'put' | 'evict';
  at?: string;
  state: LruState;
  key?: string;
  mark?: 'lookup' | 'hit' | 'new' | 'update' | 'evict';
  result?: 'hit' | 'miss';
}

export const LRU_MIN = 2;
export const LRU_MAX = 6;
export const LRU_MAX_TEXT = 8;

export const createLru = (capacity: number): LruState => ({ capacity, entries: [], gets: 0, hits: 0, evictions: 0 });

/** Hit rate counts lookups only; writes are not cache hits or misses. */
export const lruHitRate = ({ gets, hits }: LruState) => (gets === 0 ? null : hits / gets);

export function lruInit(state: LruState): LruStep[] {
  return [{ description: `Cache rỗng, chứa tối đa ${state.capacity} mục.`, op: 'init', state }];
}

const toFront = (entries: LruEntry[], entry: LruEntry) => [entry, ...entries.filter((e) => e.key !== entry.key)];

export function lruGet(state: LruState, key: string): LruStep[] {
  const steps: LruStep[] = [{ description: `GET "${key}": tra khóa trong bảng băm.`, op: 'get', at: 'lookup', state, key, mark: 'lookup' }];
  const entry = state.entries.find((e) => e.key === key);
  if (!entry) {
    steps.push({
      description: `Cache miss: "${key}" không có trong bảng băm. Thứ tự các mục không đổi.`,
      op: 'get',
      at: 'miss',
      state: { ...state, gets: state.gets + 1 },
      key,
      result: 'miss',
    });
    return steps;
  }
  const already = state.entries[0].key === key;
  steps.push({
    description: `Cache hit: "${key}" = "${entry.value}". ${already ? 'Mục này vốn đã ở đầu danh sách.' : 'Tách nút khỏi vị trí cũ và chuyển lên đầu danh sách.'}`,
    op: 'get',
    at: 'front',
    state: { ...state, gets: state.gets + 1, hits: state.hits + 1, entries: toFront(state.entries, entry) },
    key,
    mark: 'hit',
    result: 'hit',
  });
  return steps;
}

export function lruPut(state: LruState, key: string, value: string): LruStep[] {
  const steps: LruStep[] = [{ description: `PUT "${key}" = "${value}": tra khóa trong bảng băm.`, op: 'put', at: 'put', state, key, mark: 'lookup' }];
  const entry = { key, value };
  if (state.entries.some((e) => e.key === key)) {
    steps.push({
      description: `"${key}" đã tồn tại: ghi giá trị mới "${value}" và chuyển lên đầu danh sách.`,
      op: 'put',
      at: 'update',
      state: { ...state, entries: toFront(state.entries, entry) },
      key,
      mark: 'update',
    });
    return steps;
  }
  let current = state;
  if (current.entries.length >= current.capacity) {
    const victim = current.entries[current.entries.length - 1];
    steps.push({ description: `Cache đầy (${current.entries.length}/${current.capacity}). Mục cuối danh sách "${victim.key}" lâu không dùng nhất nên sẽ bị loại.`, op: 'evict', at: 'evict', state: current, key: victim.key, mark: 'evict' });
    current = { ...current, entries: current.entries.slice(0, -1), evictions: current.evictions + 1 };
    steps.push({ description: `Đã xóa "${victim.key}" khỏi danh sách và bảng băm.`, op: 'evict', at: 'evict', state: current, key: victim.key });
  }
  steps.push({
    description: `Thêm "${key}" = "${value}" vào đầu danh sách và bảng băm.`,
    op: 'put',
    at: 'insert',
    state: { ...current, entries: [entry, ...current.entries] },
    key,
    mark: 'new',
  });
  return steps;
}

export function lruResize(state: LruState, capacity: number): LruStep[] {
  const dropped = state.entries.slice(capacity);
  return [
    {
      description:
        dropped.length > 0
          ? `Giảm sức chứa còn ${capacity}: loại ${dropped.map((e) => `"${e.key}"`).join(', ')} ở cuối danh sách.`
          : `Sức chứa mới là ${capacity} mục.`,
      op: dropped.length > 0 ? 'evict' : 'init',
      state: { ...state, capacity, entries: state.entries.slice(0, capacity), evictions: state.evictions + dropped.length },
    },
  ];
}

export function lruDemo(capacity: number): LruStep[] {
  const steps = lruInit(createLru(capacity));
  const last = () => steps[steps.length - 1].state;
  const put = (k: string, v: string) => steps.push(...lruPut(last(), k, v));
  const get = (k: string) => steps.push(...lruGet(last(), k));
  put('A', '1');
  put('B', '2');
  put('C', '3');
  get('A');
  put('D', '4');
  get('B');
  put('E', '5');
  get('C');
  get('D');
  return steps;
}
