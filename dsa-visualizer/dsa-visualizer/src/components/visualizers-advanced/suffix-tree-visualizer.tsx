'use client';

import { useState } from 'react';
import { Hammer, Repeat2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AnnotatedCode } from '@/lib/viz/code';
import {
  SUFFIX_SENTINEL, SUFFIX_TREE_MAX, buildSuffixTree, longestRepeated, searchSuffixTree, suffixTreeLabel, type SuffixTreeSnapshot, type SuffixTreeStep,
} from '@/lib/viz/suffix-tree';
import { cn } from '@/lib/utils';
import { buildCode, repeatCode, searchCode } from './content/suffix-tree';
import { ButtonRow, Cells, OpForm, SvgStage, VizLayout } from './kit';
import { layoutTree } from './layout';
import { Disc, Presets, useOperations } from './stage';

const CHAR = 9.5;
const ROW = 40;
const R = 14;

/** Left to right: horizontal distance grows with the edge label, one row per leaf. */
function placeTree(tree: SuffixTreeSnapshot) {
  const { nodes: rows, columns } = layoutTree<number>(tree.root, (id) => tree.nodes[id].children);
  const spots = new Map<number, { x: number; y: number }>();
  const visit = (id: number, x: number) => {
    spots.set(id, { x, y: rows.get(id)!.x * ROW + 24 });
    tree.nodes[id].children.forEach((c) => visit(c, x + suffixTreeLabel(tree, tree.nodes[c]).length * CHAR + 2 * R + 26));
  };
  visit(tree.root, R + 6);
  return { spots, rows: columns, width: Math.max(...[...spots.values()].map((s) => s.x)) + R + 8 };
}

export function SuffixTreeVisualizer() {
  const { player, last, run } = useOperations(() => buildSuffixTree('banana'));
  const [code, setCode] = useState(buildCode);
  const [links, setLinks] = useState(true);
  const { step } = player;
  const { tree } = step;
  const { spots, rows, width } = placeTree(tree);
  const nodes = Object.values(tree.nodes);
  const input = last.tree.text.slice(0, -1);
  const start = (listing: AnnotatedCode, steps: SuffixTreeStep[]) => {
    setCode(listing);
    run(steps);
  };
  const build = (text: string) => start(buildCode, buildSuffixTree(text));

  // While building, the active point sits part-way down an edge; while searching, the match does.
  const activeChild = step.active?.edge && step.active.length > 0 ? tree.nodes[step.active.node]?.children.find((c) => tree.text[tree.nodes[c].start] === step.active!.edge) : undefined;
  const matchedOn = (id: number, length: number) => {
    if (step.path) return step.path.nodes.includes(id) ? length : step.path.partial?.node === id ? step.path.partial.length : 0;
    return id === activeChild ? Math.min(length, step.active!.length) : 0;
  };
  const span = (step.answer ?? step.pattern ?? '').length;
  const covered = (i: number) => step.positions?.some((p) => i >= p && i < p + span) ?? false;

  const validate = (raw: string, name: string, max: number) => {
    const text = raw.trim();
    if (!text) return `${name} không được để trống.`;
    if (text.includes(SUFFIX_SENTINEL)) return `${name} không được chứa ký tự ${SUFFIX_SENTINEL} vì đó là ký tự kết thúc.`;
    if (Array.from(text).length !== text.length) return `${name} chứa ký tự không được hỗ trợ.`;
    if (text.length > max) return `${name} dài tối đa ${max} ký tự.`;
    return undefined;
  };

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[
        ['active', 'Nút đang xét'], ['compare', 'Nút trong, # là mã nút'], ['default', 'Lá, số là vị trí bắt đầu của hậu tố'], ['done', 'Vị trí tìm thấy'],
        [<span key="m" className="font-mono font-bold text-viz-active underline">ab</span>, 'Phần nhãn đã khớp'],
        ...(links ? [[<span key="l" className="w-5 border-t-2 border-dashed border-viz-pivot" />, 'Liên kết hậu tố'] as [React.ReactNode, string]] : []),
      ]}
      stats={
        step.active
          ? [
              ['Điểm hoạt động', `${step.active.node === tree.root ? 'gốc' : `nút #${step.active.node}`}${step.active.length > 0 && step.active.edge ? `, "${step.active.edge}", ${step.active.length}` : ''}`],
              ['Hậu tố còn lại', step.remaining ?? '–'],
              ['Số nút', nodes.length],
              ['Số lá', nodes.filter((n) => n.suffix !== null).length],
            ]
          : [
              [step.answer !== undefined ? 'Dài nhất' : 'Mẫu', (step.answer ?? step.pattern) || '–'],
              step.answer !== undefined ? ['Độ dài', step.answer.length] : ['Đã khớp', `${step.matched ?? 0}/${step.pattern?.length ?? 0}`],
              ['Vị trí', step.positions ? step.positions.join(', ') || 'không có' : '–'],
              ['Số nút', nodes.length],
            ]
      }
      controls={
        <>
          <OpForm
            title="Văn bản"
            keep
            initial={{ text: input }}
            fields={[{ name: 'text', label: 'Văn bản', placeholder: 'banana' }]}
            hint={`Tối đa ${SUFFIX_TREE_MAX} ký tự. Ký tự kết thúc ${SUFFIX_SENTINEL} được thêm tự động.`}
            actions={[{
              label: 'Xây cây',
              icon: <Hammer aria-hidden />,
              run: (v) => {
                const problem = validate(v.text, 'Văn bản', SUFFIX_TREE_MAX);
                if (problem) return problem;
                build(v.text.trim());
              },
            }]}
          />
          <Presets label="Ví dụ" items={['banana', 'mississippi', 'abcabxabcd', 'aaaaa'].map((t) => [t, () => build(t)])} />
          <OpForm
            title={`Tìm mẫu trong "${input}"`}
            fields={[{ name: 'pattern', label: 'Mẫu', placeholder: 'ana' }]}
            actions={[{
              label: 'Tìm mẫu',
              icon: <Search aria-hidden />,
              run: (v) => {
                const problem = validate(v.pattern, 'Mẫu', SUFFIX_TREE_MAX);
                if (problem) return problem;
                start(searchCode, searchSuffixTree(last.tree, v.pattern.trim()));
              },
            }]}
          />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => start(repeatCode, longestRepeated(last.tree))}>
              <Repeat2 aria-hidden /> Chuỗi con lặp lại dài nhất
            </Button>
          </ButtonRow>
          <label className="flex min-h-6 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={links} onChange={(e) => setLinks(e.target.checked)} className="size-4 accent-primary" />
            Hiện liên kết hậu tố
          </label>
        </>
      }
    >
      <div className="space-y-4">
        <Cells
          label="Văn bản"
          cells={Array.from(tree.text).map((value, i) => ({
            value,
            top: i,
            tone: covered(i) ? 'done' : i === step.phase ? 'active' : step.phase !== undefined && i > step.phase ? 'muted' : undefined,
            focus: i === step.phase,
          }))}
        />
        <SvgStage width={width} height={rows * ROW + 12} watch={step} label={`Cây hậu tố có ${nodes.length} nút. Nhãn cạnh: ${nodes.filter((n) => n.parent !== null).map((n) => suffixTreeLabel(tree, n)).join(', ')}`}>
          {nodes.map((n) => {
            if (n.parent === null) return null;
            const a = spots.get(n.parent)!;
            const b = spots.get(n.id)!;
            const label = suffixTreeLabel(tree, n);
            const used = matchedOn(n.id, label.length);
            const bend = a.x + R + 8;
            return (
              <g key={n.id}>
                <path d={`M ${a.x} ${a.y} H ${bend} V ${b.y} H ${b.x}`} className={cn('fill-none stroke-2', used === label.length ? 'stroke-viz-active' : 'stroke-muted-foreground/45')} />
                <text y={b.y - 6} className="font-mono text-[14px] font-semibold">
                  {Array.from(label).map((c, i) => (
                    <tspan key={i} x={bend + 7 + i * CHAR} className={i < used ? 'fill-viz-active underline' : 'fill-foreground'}>
                      {c === ' ' ? '␣' : c}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
          {links && nodes.map((n) => {
            if (n.link === null || n.link === tree.root) return null;
            const a = spots.get(n.id)!;
            const b = spots.get(n.link)!;
            return <path key={n.id} d={`M ${a.x} ${a.y} C ${a.x + 34} ${a.y + (b.y - a.y) * 0.3}, ${b.x + 34} ${b.y - (b.y - a.y) * 0.3}, ${b.x} ${b.y}`} strokeDasharray="4 4" className="fill-none stroke-viz-pivot stroke-2" />;
          })}
          {nodes.map((n) => {
            const found = n.suffix !== null && step.positions?.includes(n.suffix);
            const focused = step.focus.includes(n.id);
            return (
              <Disc key={n.id} {...spots.get(n.id)!} r={R} tone={found ? 'done' : focused ? 'active' : n.suffix === null ? 'compare' : 'default'} focus={focused}>
                {n.suffix ?? (n.id === tree.root ? '' : `#${n.id}`)}
              </Disc>
            );
          })}
        </SvgStage>
        {links && <p className="text-xs text-muted-foreground">Liên kết hậu tố trỏ về gốc không được vẽ.</p>}
      </div>
    </VizLayout>
  );
}
