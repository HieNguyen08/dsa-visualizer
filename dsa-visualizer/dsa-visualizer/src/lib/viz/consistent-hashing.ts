export const RING_SIZE = 360;
export const MAX_SERVERS = 8;
export const MAX_KEYS = 16;
export const MAX_NAME_LENGTH = 12;

export interface RingServer {
  name: string;
  /** Index into the palette; kept while the server lives so colours never shift. */
  color: number;
}

export interface RingState {
  servers: RingServer[];
  replicas: number;
  keys: string[];
}

export interface RingNode {
  server: string;
  replica: number;
  angle: number;
}

export interface RingStep {
  description: string;
  op: 'init' | 'add-server' | 'remove-server' | 'add-key' | 'remove-key' | 'replicas' | 'lookup';
  at?: string;
  state: RingState;
  /** Owner of each key at this step; empty string when there is no server. */
  owners: Record<string, string>;
  activeServer?: string;
  activeNode?: { server: string; replica: number };
  activeKey?: string;
  moved: string[];
  /** Keys that plain `hash % N` would have had to move for the same change. */
  modMoved?: number;
}

/** 32-bit FNV-1a plus avalanche: names differing only in the last character still land far apart. */
export function ringHash32(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export const angleOf = (text: string) => ringHash32(text) % RING_SIZE;

/** Virtual nodes sorted clockwise; ties are broken by name so ownership never depends on insertion order. */
export function buildRing({ servers, replicas }: Pick<RingState, 'servers' | 'replicas'>): RingNode[] {
  return servers
    .flatMap(({ name }) =>
      Array.from({ length: replicas }, (_, replica) => ({ server: name, replica, angle: angleOf(`${name}#${replica}`) })),
    )
    .sort((a, b) => a.angle - b.angle || (a.server < b.server ? -1 : a.server > b.server ? 1 : a.replica - b.replica));
}

/** First node clockwise from `angle`, wrapping past 360° back to the start. */
export function findOwner(ring: RingNode[], angle: number): { node: RingNode; wrapped: boolean } | null {
  if (ring.length === 0) return null;
  let low = 0;
  let high = ring.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (ring[mid].angle < angle) low = mid + 1;
    else high = mid;
  }
  return { node: ring[low % ring.length], wrapped: low === ring.length };
}

export function assignKeys(state: RingState): Record<string, string> {
  const ring = buildRing(state);
  return Object.fromEntries(state.keys.map((k) => [k, findOwner(ring, angleOf(k))?.node.server ?? '']));
}

export function ringInit(state: RingState): RingStep[] {
  return [
    {
      description: `Vòng băm có ${state.servers.length} máy chủ, mỗi máy ${state.replicas} nút ảo, và ${state.keys.length} khóa.`,
      op: 'init',
      state,
      owners: assignKeys(state),
      moved: [],
    },
  ];
}

const movedKeys = (before: Record<string, string>, after: Record<string, string>) =>
  Object.keys(after).filter((k) => k in before && before[k] !== after[k]);

function modMoved(state: RingState, next: RingState): number {
  const [a, b] = [state.servers.length, next.servers.length];
  if (a === 0 || b === 0) return state.keys.length;
  return state.keys.filter((k) => ringHash32(k) % a !== ringHash32(k) % b).length;
}

export function addServer(state: RingState, name: string): RingStep[] {
  const used = new Set(state.servers.map((s) => s.color));
  const color = Array.from({ length: MAX_SERVERS }, (_, i) => i).find((i) => !used.has(i)) ?? 0;
  const next: RingState = { ...state, servers: [...state.servers, { name, color }] };
  const before = assignKeys(state);
  const owners = assignKeys(next);
  const steps: RingStep[] = [];
  for (let replica = 0; replica < state.replicas; replica++) {
    steps.push({
      description: `Đặt nút ảo ${replica + 1}/${state.replicas} của "${name}" tại góc ${angleOf(`${name}#${replica}`)}°.`,
      op: 'add-server',
      at: 'node',
      state: next,
      owners: before,
      activeServer: name,
      activeNode: { server: name, replica },
      moved: [],
    });
  }
  const moved = movedKeys(before, owners);
  const mod = modMoved(state, next);
  steps.push({
    description:
      moved.length === 0
        ? `Không khóa nào rơi vào cung mới của "${name}", nên không phải di chuyển dữ liệu.`
        : `${moved.length}/${state.keys.length} khóa chuyển sang "${name}": ${moved.join(', ')}. Các khóa khác giữ nguyên máy chủ.`,
    op: 'add-server',
    at: 'assign',
    state: next,
    owners,
    activeServer: name,
    moved,
    modMoved: mod,
  });
  return steps;
}

export function removeServer(state: RingState, name: string): RingStep[] {
  const next: RingState = { ...state, servers: state.servers.filter((s) => s.name !== name) };
  const before = assignKeys(state);
  const owners = assignKeys(next);
  const moved = movedKeys(before, owners);
  return [
    {
      description: `Chuẩn bị gỡ "${name}": máy này đang giữ ${moved.length} khóa.`,
      op: 'remove-server',
      at: 'remove',
      state,
      owners: before,
      activeServer: name,
      moved: [],
    },
    {
      description:
        moved.length === 0
          ? `Đã gỡ "${name}". Không khóa nào phải di chuyển.`
          : `Đã gỡ "${name}". Chỉ ${moved.length}/${state.keys.length} khóa của máy này chuyển sang nút kế tiếp theo chiều kim đồng hồ: ${moved.join(', ')}.`,
      op: 'remove-server',
      at: 'assign',
      state: next,
      owners,
      moved,
      modMoved: modMoved(state, next),
    },
  ];
}

export function lookupKey(state: RingState, key: string, op: 'add-key' | 'lookup' = 'lookup'): RingStep[] {
  const added = op === 'add-key' && !state.keys.includes(key);
  const next = added ? { ...state, keys: [...state.keys, key] } : state;
  const angle = angleOf(key);
  const found = findOwner(buildRing(state), angle);
  const owners = assignKeys(state);
  const steps: RingStep[] = [
    { description: `Băm khóa "${key}" được góc ${angle}°.`, op, at: 'hash', state: next, owners: { ...owners, [key]: '' }, activeKey: key, moved: [] },
  ];
  if (!found) return steps;
  const { node, wrapped } = found;
  steps.push({
    description: wrapped
      ? `Không còn nút nào từ ${angle}° tới 359°, nên vòng qua 0° và gặp nút ảo của "${node.server}" ở ${node.angle}°.`
      : `Đi theo chiều kim đồng hồ từ ${angle}°, nút đầu tiên gặp là nút ảo của "${node.server}" ở ${node.angle}°.`,
    op,
    at: wrapped ? 'wrap' : 'search',
    state: next,
    owners: { ...owners, [key]: node.server },
    activeKey: key,
    activeNode: { server: node.server, replica: node.replica },
    activeServer: node.server,
    moved: [],
  });
  return steps;
}

export function removeKey(state: RingState, key: string): RingStep[] {
  const next = { ...state, keys: state.keys.filter((k) => k !== key) };
  return [{ description: `Đã xóa khóa "${key}" khỏi vòng băm.`, op: 'remove-key', state: next, owners: assignKeys(next), moved: [] }];
}

export function setReplicas(state: RingState, replicas: number): RingStep[] {
  const next = { ...state, replicas };
  const owners = assignKeys(next);
  const moved = movedKeys(assignKeys(state), owners);
  return [
    {
      description: `Mỗi máy chủ giờ có ${replicas} nút ảo; ${moved.length} khóa đổi máy chủ.`,
      op: 'replicas',
      at: 'node',
      state: next,
      owners,
      moved,
    },
  ];
}

export const RING_DEMO: RingState = {
  servers: [
    { name: 'Server A', color: 0 },
    { name: 'Server B', color: 1 },
    { name: 'Server C', color: 2 },
  ],
  replicas: 3,
  keys: ['user123', 'data456', 'file789', 'cache001', 'img42', 'cart7'],
};

export function ringDemo(): RingStep[] {
  const steps = ringInit(RING_DEMO);
  const last = () => steps[steps.length - 1].state;
  steps.push(...lookupKey(last(), 'order55', 'add-key'));
  steps.push(...addServer(last(), 'Server G'));
  steps.push(...removeServer(last(), 'Server A'));
  return steps;
}
