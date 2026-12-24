'use client';

import { ListTree, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Tone } from '@/lib/viz/tones';
import {
  TRIE_MAX_LENGTH, TRIE_MAX_WORDS, emptyTrie, trieDelete, trieDemo, trieInit, trieInsert, triePrefix, trieSearch, trieWords,
} from '@/lib/viz/trie';
import { code } from './content/trie';
import { ButtonRow, OpForm, SvgStage, VizLayout } from './kit';
import { layoutTree } from './layout';
import { Disc, Edge, useOperations } from './stage';

const GAP = 48;
const LEVEL = 62;

export function TrieVisualizer() {
  const { player, last, run } = useOperations(trieDemo);
  const { step } = player;
  const tree = layoutTree<string>('', (id) => step.state[id].children.map((c) => id + c));
  const nodes = [...tree.nodes.values()].map((n) => ({ ...n, x: n.x * GAP + GAP / 2 + 4, y: n.depth * LEVEL + 28 }));
  const at = new Map(nodes.map((n) => [n.id, n]));
  const words = trieWords(step.state);

  const tone = (id: string): Tone => {
    if (id === step.created) return 'done';
    if (id === step.current) return 'active';
    if (step.suggestions?.includes(id)) return 'done';
    return step.path !== null && step.path.startsWith(id) ? 'compare' : 'default';
  };
  const parse = (raw: string): { word: string } | { error: string } => {
    const word = raw.trim().normalize('NFC').toLocaleUpperCase('vi');
    if (!word) return { error: 'Từ không được để trống.' };
    if (!/^\p{L}+$/u.test(word)) return { error: 'Chỉ dùng chữ cái, không có số, dấu cách hoặc ký hiệu.' };
    if (word.length > TRIE_MAX_LENGTH) return { error: `Từ dài tối đa ${TRIE_MAX_LENGTH} chữ cái.` };
    return { word };
  };

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[
        ['active', 'Đang xét'], ['compare', 'Đường đã đi'], ['done', 'Vừa tạo hoặc được gợi ý'], ['default', 'Nút khác'],
        [<span key="e" className="size-3 rounded-full border-2 border-viz-pivot" />, 'Kết thúc một từ'],
      ]}
      stats={[
        ['Số từ', words.length],
        ['Số nút', nodes.length],
        ['Tổng số chữ cái', words.reduce((sum, w) => sum + w.length, 0)],
        ['Độ sâu', tree.depth],
        ['Kết quả', step.suggestions ? `${step.suggestions.length} gợi ý` : step.found === undefined ? '–' : step.found ? 'Có trong trie' : 'Không có'],
      ]}
      controls={
        <>
          <OpForm
            title="Thao tác với từ"
            fields={[{ name: 'word', label: 'Từ', placeholder: 'Nhập từ, ví dụ CARE', maxLength: 30 }]}
            hint={`Tối đa ${TRIE_MAX_LENGTH} chữ cái, tự động viết hoa.`}
            actions={[
              {
                label: 'Chèn',
                icon: <Plus aria-hidden />,
                run: (v) => {
                  const p = parse(v.word);
                  if ('error' in p) return p.error;
                  const existing = trieWords(last.state);
                  if (existing.length >= TRIE_MAX_WORDS && !existing.includes(p.word)) return `Trie đã đủ ${TRIE_MAX_WORDS} từ, hãy xóa bớt trước khi chèn.`;
                  run(trieInsert(last.state, p.word));
                },
              },
              {
                label: 'Tìm',
                icon: <Search aria-hidden />,
                run: (v) => {
                  const p = parse(v.word);
                  if ('error' in p) return p.error;
                  run(trieSearch(last.state, p.word));
                },
              },
              {
                label: 'Gợi ý',
                icon: <ListTree aria-hidden />,
                run: (v) => {
                  const p = parse(v.word);
                  if ('error' in p) return p.error;
                  run(triePrefix(last.state, p.word));
                },
              },
              {
                label: 'Xóa',
                icon: <Trash2 aria-hidden />,
                run: (v) => {
                  const p = parse(v.word);
                  if ('error' in p) return p.error;
                  run(trieDelete(last.state, p.word));
                },
              },
            ]}
          />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(trieInit(emptyTrie()))}>
              <X aria-hidden /> Xóa hết
            </Button>
            <Button size="sm" variant="ghost" onClick={() => run(trieDemo())}>
              <RotateCcw aria-hidden /> Chạy ví dụ
            </Button>
          </ButtonRow>
        </>
      }
    >
      <SvgStage width={Math.max(1, tree.columns) * GAP + 8} height={(tree.depth + 1) * LEVEL + 4} watch={step} label={`Trie chứa các từ: ${words.join(', ') || 'chưa có từ nào'}`}>
        {nodes.map((n) => n.id !== '' && <Edge key={n.id} from={at.get(n.id.slice(0, -1))!} to={n} className={step.path?.startsWith(n.id) ? 'stroke-viz-compare' : undefined} />)}
        {nodes.map((n) => (
          <Disc key={n.id} x={n.x} y={n.y} r={16} tone={tone(n.id)} ring={step.state[n.id].end ? 'pivot' : undefined} focus={n.id === step.current}>
            {n.id === '' ? '•' : n.id.slice(-1)}
          </Disc>
        ))}
      </SvgStage>
      <WordList title="Các từ trong trie" words={words} marked={step.suggestions ?? (step.found && step.word ? [step.word] : [])} />
    </VizLayout>
  );
}

function WordList({ title, words, marked }: { title: string; words: string[]; marked: string[] }) {
  return (
    <div className="mt-4">
      <h3 className="mb-1.5 text-sm font-medium">{title}</h3>
      {words.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có từ nào.</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {words.map((w) => (
            <li key={w} className={`rounded-md border px-2 py-0.5 font-mono text-sm ${marked.includes(w) ? 'border-transparent bg-viz-done text-viz-foreground' : ''}`}>
              {w}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
