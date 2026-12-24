'use client';

import { useState } from 'react';
import { Plus, RotateCcw, Search, Shuffle, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AnnotatedCode } from '@/lib/viz/code';
import { parseInteger, randomInt } from '@/lib/viz/input';
import {
  RB_KEY_LIMIT, RB_MAX_NODES, rbBlackHeight, rbDelete, rbDemo, rbFrom, rbHeight, rbInit, rbInsert, rbKeys, rbSearch, type RBNode, type RBStep,
} from '@/lib/viz/red-black-tree';
import { deleteCode, insertCode, searchCode } from './content/red-black-tree';
import { ButtonRow, EmptyStage, OpForm, SvgStage, VizLayout } from './kit';
import { Disc, Edge, useOperations } from './stage';

const GAP = 44;
const LEVEL = 66;
const R = 18;
const COLOR = {
  red: 'fill-red-600',
  black: 'fill-neutral-900 stroke-neutral-500 [stroke-width:1.5px]',
};

interface Spot { node: RBNode; parent: RBNode | null; x: number; y: number }

function placeNodes(root: RBNode | null) {
  const spots = new Map<number, Spot>();
  const visit = (node: RBNode | null, parent: RBNode | null, depth: number) => {
    if (!node) return;
    visit(node.left, node, depth + 1);
    spots.set(node.key, { node, parent, x: 0, y: depth * LEVEL + R + 10 });
    spots.get(node.key)!.x = [...spots.keys()].length * GAP;
    visit(node.right, node, depth + 1);
  };
  visit(root, null, 0);
  return spots;
}

export function RedBlackTreeVisualizer() {
  const { player, last, run } = useOperations(rbDemo);
  const [code, setCode] = useState(insertCode);
  const { step } = player;
  const spots = placeNodes(step.root);
  const keys = rbKeys(last.root);
  const { doubleBlack } = step;
  const under = doubleBlack && doubleBlack.key === null && doubleBlack.parent !== null ? spots.get(doubleBlack.parent) : undefined;
  const hole = under && { x: under.x + (doubleBlack!.side === 'left' ? -GAP / 2 : GAP / 2), y: under.y + LEVEL };

  const start = (listing: AnnotatedCode, steps: RBStep[]) => {
    setCode(listing);
    run(steps);
  };

  const key = (raw: string) => parseInteger(raw, { min: 0, max: RB_KEY_LIMIT, name: 'Khóa' });

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[
        [<span key="r" className="size-3 rounded-full bg-red-600" />, 'Nút đỏ'],
        [<span key="b" className="size-3 rounded-full border border-neutral-500 bg-neutral-900" />, 'Nút đen'],
        [<span key="f" className="size-3 rounded-full border-2 border-viz-active" />, 'Đang xét'],
        [<span key="d" className="size-3 rounded-full border-2 border-viz-pivot" />, 'Thiếu một nút đen (đen kép)'],
      ]}
      stats={[
        ['Số nút', spots.size],
        ['Chiều cao', rbHeight(step.root)],
        ['Chiều cao đen', rbBlackHeight(step.root)],
        ['Số phép xoay', step.rotations],
        ['Tính chất', step.violations.length === 0 ? 'Hợp lệ' : 'Đang vi phạm'],
      ]}
      controls={
        <>
          <OpForm
            title="Thao tác với khóa"
            fields={[{ name: 'key', label: 'Khóa', placeholder: 'Nhập số, ví dụ 12', numeric: true }]}
            hint={`Số nguyên từ 0 đến ${RB_KEY_LIMIT}. Cây chứa tối đa ${RB_MAX_NODES} khóa.`}
            actions={[
              {
                label: 'Chèn',
                icon: <Plus aria-hidden />,
                run: (v) => {
                  const k = key(v.key);
                  if (!k.ok) return k.error;
                  if (keys.length >= RB_MAX_NODES && !keys.includes(k.value)) return `Cây đã đủ ${RB_MAX_NODES} khóa, hãy xóa bớt trước khi chèn.`;
                  start(insertCode, rbInsert(last.root, k.value));
                },
              },
              {
                label: 'Tìm',
                icon: <Search aria-hidden />,
                run: (v) => {
                  const k = key(v.key);
                  if (!k.ok) return k.error;
                  start(searchCode, rbSearch(last.root, k.value));
                },
              },
              {
                label: 'Xóa',
                icon: <Trash2 aria-hidden />,
                run: (v) => {
                  const k = key(v.key);
                  if (!k.ok) return k.error;
                  start(deleteCode, rbDelete(last.root, k.value));
                },
              },
            ]}
          />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => start(insertCode, rbInit(rbFrom(randomKeys(12))))}>
              <Shuffle aria-hidden /> Cây ngẫu nhiên
            </Button>
            <Button size="sm" variant="outline" onClick={() => start(insertCode, rbInit())}>
              <X aria-hidden /> Xóa hết
            </Button>
            <Button size="sm" variant="ghost" onClick={() => start(insertCode, rbDemo())}>
              <RotateCcw aria-hidden /> Chạy ví dụ
            </Button>
          </ButtonRow>
        </>
      }
    >
      {!step.root ? (
        <EmptyStage>Cây rỗng. Hãy chèn một khóa.</EmptyStage>
      ) : (
        <SvgStage
          width={(spots.size + 1) * GAP}
          height={Math.max(3, rbHeight(last.root), rbHeight(step.root) + (hole ? 1 : 0)) * LEVEL + 10}
          watch={step}
          label={`Cây đỏ-đen: ${[...spots.values()].map(({ node }) => `${node.key} ${node.color === 'red' ? 'đỏ' : 'đen'}`).join(', ')}`}
        >
          {[...spots.values()].map((s) => s.parent && <Edge key={s.node.key} from={spots.get(s.parent.key)!} to={s} />)}
          {under && hole && <Edge from={under} to={hole} dashed className="stroke-viz-pivot" />}
          {[...spots.values()].map(({ node, x, y }) => {
            const doubled = doubleBlack?.key === node.key;
            const focused = step.focus.includes(node.key);
            return (
              <Disc key={node.key} x={x} y={y} r={R} className={COLOR[node.color]} ring={doubled ? 'pivot' : focused ? 'active' : undefined} focus={doubled || focused}>
                {node.key}
              </Disc>
            );
          })}
          {hole && (
            <g transform={`translate(${hole.x} ${hole.y})`}>
              <rect x={-17} y={-12} width={34} height={24} rx={5} className="fill-neutral-900 stroke-viz-pivot stroke-[3px]" />
              <text textAnchor="middle" dominantBaseline="central" className="fill-white font-mono text-[11px] font-semibold">NIL</text>
            </g>
          )}
        </SvgStage>
      )}
      {step.violations.length > 0 && (
        <ul className="mt-3 list-disc pl-5 text-sm font-medium text-destructive">
          {step.violations.map((v) => <li key={v}>{v}</li>)}
        </ul>
      )}
      <p className="mt-3 text-center text-xs text-muted-foreground">Lá NIL (đều màu đen) không được vẽ để hình gọn hơn.</p>
    </VizLayout>
  );
}

function randomKeys(count: number): number[] {
  const keys = new Set<number>();
  while (keys.size < count) keys.add(randomInt(1, 99));
  return [...keys];
}
