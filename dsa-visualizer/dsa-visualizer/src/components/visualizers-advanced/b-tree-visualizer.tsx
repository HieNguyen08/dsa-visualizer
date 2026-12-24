'use client';

import { useState } from 'react';
import { Plus, RotateCcw, Search, Shuffle, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  BTREE_KEY_LIMIT, BTREE_MAX_KEYS, BTREE_MAX_ORDER, BTREE_MIN_ORDER, btreeDelete, btreeDemo, btreeFrom, btreeHeight, btreeInit, btreeInsert, btreeKeys,
  btreeNodes, btreeSearch, maxKeys, minKeys, type BNode, type BTreeStep,
} from '@/lib/viz/b-tree';
import type { AnnotatedCode } from '@/lib/viz/code';
import { parseInteger, randomInt } from '@/lib/viz/input';
import { cn } from '@/lib/utils';
import { deleteCode, insertCode, searchCode } from './content/b-tree';
import { ButtonRow, EmptyStage, MOVE, OpForm, RangeField, SvgStage, VizLayout } from './kit';
import { Edge, useOperations } from './stage';

const KEY = 34;
const GAP = 14;
const LEVEL = 82;
const H = 36;

interface Box { node: BNode; x: number; y: number; width: number; parent: Box | null; slot: number }

const ownWidth = (node: BNode) => Math.max(1, node.keys.length) * KEY + 6;
const span = (node: BNode): number => Math.max(ownWidth(node), node.children.reduce((sum, c) => sum + span(c) + GAP, -GAP));

/** Subtrees sit side by side with the parent centred above them. `x` is the left edge of the box. */
function placeBoxes(root: BNode | null): Box[] {
  const boxes: Box[] = [];
  const visit = (node: BNode, left: number, depth: number, parent: Box | null, slot: number) => {
    const total = span(node);
    const width = ownWidth(node);
    const box: Box = { node, x: left + (total - width) / 2, y: depth * LEVEL + 6, width, parent, slot };
    boxes.push(box);
    const inner = node.children.reduce((sum, c) => sum + span(c) + GAP, -GAP);
    let x = left + (total - inner) / 2;
    node.children.forEach((c, i) => {
      visit(c, x, depth + 1, box, i);
      x += span(c) + GAP;
    });
  };
  if (root) visit(root, 4, 0, null, 0);
  return boxes;
}

export function BTreeVisualizer() {
  const { player, last, run } = useOperations(() => btreeDemo(4));
  const [code, setCode] = useState(insertCode);
  const { step } = player;
  const { root, order } = step.state;
  const boxes = placeBoxes(root);
  const keys = btreeKeys(last.state.root);
  const start = (listing: AnnotatedCode, steps: BTreeStep[]) => {
    setCode(listing);
    run(steps);
  };
  const key = (raw: string) => parseInteger(raw, { min: 0, max: BTREE_KEY_LIMIT, name: 'Khóa' });

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[
        ['active', 'Khóa đang xét'],
        [<span key="f" className="h-3 w-4 rounded-sm border-2 border-viz-active" />, 'Nút đang xét'],
        [<span key="i" className="h-3 w-4 rounded-sm border-2 border-viz-swap" />, 'Nút quá đầy hoặc thiếu khóa'],
      ]}
      stats={[
        ['Bậc m', order],
        ['Khóa mỗi nút', `${minKeys(order)} đến ${maxKeys(order)}`],
        ['Số khóa', btreeKeys(root).length],
        ['Số nút', btreeNodes(root).length],
        ['Số tầng', btreeHeight(root)],
      ]}
      controls={
        <>
          <OpForm
            title="Thao tác với khóa"
            fields={[{ name: 'key', label: 'Khóa', placeholder: 'Nhập số, ví dụ 33', numeric: true }]}
            hint={`Số nguyên từ 0 đến ${BTREE_KEY_LIMIT}. Cây chứa tối đa ${BTREE_MAX_KEYS} khóa.`}
            actions={[
              {
                label: 'Chèn',
                icon: <Plus aria-hidden />,
                run: (v) => {
                  const k = key(v.key);
                  if (!k.ok) return k.error;
                  if (keys.length >= BTREE_MAX_KEYS && !keys.includes(k.value)) return `Cây đã đủ ${BTREE_MAX_KEYS} khóa, hãy xóa bớt trước khi chèn.`;
                  start(insertCode, btreeInsert(last.state, k.value));
                },
              },
              {
                label: 'Tìm',
                icon: <Search aria-hidden />,
                run: (v) => {
                  const k = key(v.key);
                  if (!k.ok) return k.error;
                  start(searchCode, btreeSearch(last.state, k.value));
                },
              },
              {
                label: 'Xóa',
                icon: <Trash2 aria-hidden />,
                run: (v) => {
                  const k = key(v.key);
                  if (!k.ok) return k.error;
                  start(deleteCode, btreeDelete(last.state, k.value));
                },
              },
            ]}
          />
          <RangeField
            label="Bậc của cây (m)"
            value={last.state.order}
            min={BTREE_MIN_ORDER}
            max={BTREE_MAX_ORDER}
            onChange={(m) => start(insertCode, btreeInit(btreeFrom(m, keys)))}
          />
          <p className="text-xs text-muted-foreground">Đổi bậc sẽ xếp lại các khóa đang có vào cây mới.</p>
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => start(insertCode, btreeInit(btreeFrom(last.state.order, randomKeys(18))))}>
              <Shuffle aria-hidden /> Cây ngẫu nhiên
            </Button>
            <Button size="sm" variant="outline" onClick={() => start(insertCode, btreeInit({ order: last.state.order, root: null }))}>
              <X aria-hidden /> Xóa hết
            </Button>
            <Button size="sm" variant="ghost" onClick={() => start(insertCode, btreeDemo(last.state.order))}>
              <RotateCcw aria-hidden /> Chạy ví dụ
            </Button>
          </ButtonRow>
        </>
      }
    >
      {!root ? (
        <EmptyStage>Cây rỗng. Hãy chèn một khóa.</EmptyStage>
      ) : (
        <SvgStage
          width={span(root) + 8}
          height={Math.max(2, btreeHeight(root), btreeHeight(last.state.root)) * LEVEL - 30}
          watch={step}
          label={`Cây B bậc ${order}: ${boxes.map(({ node }) => `[${node.keys.join(', ')}]`).join(' ')}`}
        >
          {boxes.map((b) => b.parent && (
            <Edge key={b.node.id} from={{ x: b.parent.x + 3 + b.slot * KEY, y: b.parent.y + H }} to={{ x: b.x + b.width / 2, y: b.y }} />
          ))}
          {boxes.map(({ node, x, y, width }) => {
            const invalid = step.invalid === node.id;
            const focused = step.focus.includes(node.id);
            return (
              <g key={node.id} className={MOVE} style={{ transform: `translate(${x}px, ${y}px)` }} data-focus={focused || invalid || undefined}>
                <rect
                  width={width}
                  height={H}
                  rx={7}
                  className={cn('fill-secondary transition-[stroke] motion-reduce:transition-none', invalid ? 'stroke-viz-swap stroke-[3px]' : focused ? 'stroke-viz-active stroke-[3px]' : 'stroke-muted-foreground/50')}
                />
                {node.keys.map((k, i) => {
                  const marked = step.keys.includes(k);
                  return (
                    <g key={k}>
                      {marked && <rect x={3 + i * KEY + 2} y={4} width={KEY - 4} height={H - 8} rx={5} className="fill-viz-active" />}
                      {i > 0 && <line x1={3 + i * KEY} x2={3 + i * KEY} y1={7} y2={H - 7} className="stroke-muted-foreground/40" />}
                      <text x={3 + i * KEY + KEY / 2} y={H / 2} textAnchor="middle" dominantBaseline="central" className={cn('font-mono text-[13px] font-semibold', marked ? 'fill-viz-foreground' : 'fill-secondary-foreground')}>
                        {k}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </SvgStage>
      )}
    </VizLayout>
  );
}

function randomKeys(count: number): number[] {
  const keys = new Set<number>();
  while (keys.size < count) keys.add(randomInt(1, 99));
  return [...keys];
}
