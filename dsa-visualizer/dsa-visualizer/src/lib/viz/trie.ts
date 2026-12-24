export interface TrieNode {
  end: boolean;
  /** Next characters, kept sorted. */
  children: string[];
}

/** Every node is identified by the prefix it spells; the root is ''. */
export type TrieState = Record<string, TrieNode>;

export interface TrieStep {
  description: string;
  op: 'init' | 'insert' | 'search' | 'prefix' | 'delete';
  at?: string;
  state: TrieState;
  word: string;
  /** Prefix (node id) the cursor is on. */
  current: string | null;
  /** Deepest prefix matched so far; every ancestor is on the path. */
  path: string | null;
  created?: string;
  found?: boolean;
  suggestions?: string[];
}

export const TRIE_MAX_WORDS = 16;
export const TRIE_MAX_LENGTH = 10;
export const TRIE_DEMO = ['CAT', 'CATS', 'DOG', 'DOGS', 'CAR', 'CARD'];

export const emptyTrie = (): TrieState => ({ '': { end: false, children: [] } });

/** Words below `prefix` in lexicographic order. */
export function trieWords(state: TrieState, prefix = ''): string[] {
  const node = state[prefix];
  if (!node) return [];
  return [...(node.end ? [prefix] : []), ...node.children.flatMap((c) => trieWords(state, prefix + c))];
}

export const trieInit = (state: TrieState): TrieStep[] => [
  { description: Object.keys(state).length === 1 ? 'Trie rỗng, chỉ có nút gốc.' : `Trie đang chứa ${trieWords(state).length} từ.`, op: 'init', state, word: '', current: null, path: null },
];

export function trieInsert(initial: TrieState, word: string): TrieStep[] {
  let state = initial;
  const steps: TrieStep[] = [{ description: `Chèn "${word}": bắt đầu từ gốc.`, op: 'insert', at: 'root', state, word, current: '', path: '' }];
  let prefix = '';
  for (const char of word) {
    const child = prefix + char;
    if (state[child]) {
      steps.push({ description: `Đã có nhánh '${char}': đi xuống nút "${child}".`, op: 'insert', at: 'walk', state, word, current: child, path: child });
    } else {
      const node = state[prefix];
      state = { ...state, [prefix]: { ...node, children: [...node.children, char].sort() }, [child]: { end: false, children: [] } };
      steps.push({ description: `Chưa có nhánh '${char}': tạo nút mới "${child}".`, op: 'insert', at: 'create', state, word, current: child, path: child, created: child });
    }
    prefix = child;
  }
  const existed = state[prefix].end;
  state = { ...state, [prefix]: { ...state[prefix], end: true } };
  steps.push({ description: existed ? `"${word}" đã có sẵn trong trie.` : `Đánh dấu nút cuối: "${word}" là một từ hoàn chỉnh.`, op: 'insert', at: 'mark', state, word, current: prefix, path: prefix });
  return steps;
}

/** Follows `text` from the root and reports how far it got. */
function follow(state: TrieState, text: string, op: TrieStep['op']): { steps: TrieStep[]; reached: boolean } {
  const steps: TrieStep[] = [{ description: `Tìm "${text}": bắt đầu từ gốc.`, op, at: 'root', state, word: text, current: '', path: '' }];
  let prefix = '';
  for (const char of text) {
    const child = prefix + char;
    if (!state[child]) {
      steps.push({ description: `Nút ${prefix ? `"${prefix}"` : 'gốc'} không có nhánh '${char}': "${text}" không tồn tại trong trie.`, op, at: 'missing', state, word: text, current: prefix, path: prefix, found: false, suggestions: op === 'prefix' ? [] : undefined });
      return { steps, reached: false };
    }
    prefix = child;
    steps.push({ description: `Theo nhánh '${char}' tới nút "${child}".`, op, at: 'walk', state, word: text, current: child, path: child });
  }
  return { steps, reached: true };
}

export function trieSearch(state: TrieState, word: string): TrieStep[] {
  const { steps, reached } = follow(state, word, 'search');
  if (reached) {
    const found = state[word].end;
    steps.push({ description: found ? `Nút cuối được đánh dấu: "${word}" có trong trie.` : `"${word}" chỉ là tiền tố, nút cuối không được đánh dấu là từ hoàn chỉnh.`, op: 'search', at: 'check', state, word, current: word, path: word, found });
  }
  return steps;
}

export function triePrefix(state: TrieState, prefix: string): TrieStep[] {
  const { steps, reached } = follow(state, prefix, 'prefix');
  if (reached) {
    const suggestions = trieWords(state, prefix);
    steps.push({ description: `Duyệt cây con của "${prefix}": có ${suggestions.length} từ gợi ý theo thứ tự từ điển.`, op: 'prefix', at: 'collect', state, word: prefix, current: prefix, path: prefix, found: true, suggestions });
  }
  return steps;
}

export function trieDelete(initial: TrieState, word: string): TrieStep[] {
  const { steps, reached } = follow(initial, word, 'delete');
  if (!reached) return steps;
  let state = initial;
  if (!state[word].end) {
    steps.push({ description: `"${word}" chỉ là tiền tố chứ không phải một từ, không có gì để xóa.`, op: 'delete', at: 'check', state, word, current: word, path: word, found: false });
    return steps;
  }
  state = { ...state, [word]: { ...state[word], end: false } };
  steps.push({ description: `Bỏ dấu kết thúc từ tại "${word}".`, op: 'delete', at: 'unmark', state, word, current: word, path: word, found: true });
  const chars = Array.from(word);
  while (chars.length > 0) {
    const id = chars.join('');
    const node = state[id];
    if (node.end || node.children.length > 0) {
      steps.push({ description: `Nút "${id}" ${node.end ? 'là một từ khác' : 'còn nhánh con'}: giữ lại và dừng.`, op: 'delete', at: 'prune', state, word, current: id, path: id, found: true });
      return steps;
    }
    const char = chars.pop()!;
    const parent = chars.join('');
    const next = { ...state, [parent]: { ...state[parent], children: state[parent].children.filter((c) => c !== char) } };
    delete next[id];
    state = next;
    steps.push({ description: `Nút "${id}" không còn nhánh con và không kết thúc từ nào: xóa nút.`, op: 'delete', at: 'prune', state, word, current: parent, path: parent, found: true });
  }
  return steps;
}

export function trieFrom(words: string[]): TrieState {
  return words.reduce((state, word) => {
    const steps = trieInsert(state, word);
    return steps[steps.length - 1].state;
  }, emptyTrie());
}

export function trieDemo(): TrieStep[] {
  const steps = trieInit(emptyTrie());
  for (const word of TRIE_DEMO) steps.push(...trieInsert(steps[steps.length - 1].state, word));
  return steps;
}
