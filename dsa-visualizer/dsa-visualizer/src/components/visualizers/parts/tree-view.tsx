import type { ReactNode } from 'react';
import { MOVE, SVG_FILL, SVG_TEXT, SvgStage } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import { layoutTree, type TreeShape } from '@/lib/viz/tree-layout';
import type { Tone } from '@/lib/viz/tones';

const ROW = 66;
const RADIUS = 18;
const PAD = 26;

interface TreeViewProps<T extends TreeShape<T>> {
  root: T | null;
  idOf: (node: T) => number;
  labelOf: (node: T) => ReactNode;
  toneOf?: (node: T) => Tone | undefined;
  /** Small text under the node. */
  noteOf?: (node: T) => ReactNode;
  edgeLabelOf?: (side: 'left' | 'right') => string;
  /** Keeps the drawing from jumping in size while the tree grows. */
  minDepth?: number;
  label: string;
}

/** Binary tree drawn at a fixed scale; wide trees scroll and follow the highlighted node. */
export function TreeView<T extends TreeShape<T>>({ root, idOf, labelOf, toneOf, noteOf, edgeLabelOf, minDepth = 1, label }: TreeViewProps<T>) {
  const { nodes, width, depth } = layoutTree(root);
  // Small trees get more room.
  const column = width <= 7 ? 58 : 44;
  const px = (x: number) => PAD + x * column;
  const py = (d: number) => PAD + d * ROW;
  const position = new Map(nodes.map((p) => [p.node, p]));
  // Highest-priority highlight wins the viewport.
  const focus = (['compare', 'swap', 'pivot', 'done', 'active'] as const).map((tone) => nodes.findLast((p) => toneOf?.(p.node) === tone)).find(Boolean);

  return (
    <SvgStage width={2 * PAD + width * column} height={2 * PAD + (Math.max(depth, minDepth) - 1) * ROW + (noteOf ? 10 : 0)} label={label} watch={focus}>
      {nodes.map(({ node, x, depth: d, parent, side }) => {
        if (!parent || !side) return null;
        const from = position.get(parent)!;
        return (
          <g key={`e${idOf(node)}`}>
            <line x1={px(from.x)} y1={py(from.depth)} x2={px(x)} y2={py(d)} strokeWidth={2} className="stroke-border" />
            {edgeLabelOf && (
              <text x={(px(from.x) + px(x)) / 2 + (side === 'left' ? -8 : 8)} y={(py(from.depth) + py(d)) / 2 + 2} textAnchor="middle" className="fill-muted-foreground font-mono text-xs font-semibold">
                {edgeLabelOf(side)}
              </text>
            )}
          </g>
        );
      })}
      {/* Stable order: React would otherwise move DOM nodes and cancel their transitions. */}
      {[...nodes]
        .sort((a, b) => idOf(a.node) - idOf(b.node))
        .map(({ node, x, depth: d }) => {
          const tone = toneOf?.(node) ?? 'default';
          return (
            <g key={idOf(node)} data-focus={focus?.node === node || undefined} style={{ transform: `translate(${px(x)}px, ${py(d)}px)` }} className={MOVE}>
              <circle r={RADIUS} className={cn(SVG_FILL[tone], 'stroke-card transition-colors motion-reduce:transition-none')} strokeWidth={2} />
              <text dy="0.35em" textAnchor="middle" className={cn(SVG_TEXT[tone], 'font-mono text-[13px] font-semibold')}>
                {labelOf(node)}
              </text>
              {noteOf && (
                <text y={RADIUS + 13} textAnchor="middle" className="fill-muted-foreground font-mono text-[10px]">
                  {noteOf(node)}
                </text>
              )}
            </g>
          );
        })}
    </SvgStage>
  );
}
