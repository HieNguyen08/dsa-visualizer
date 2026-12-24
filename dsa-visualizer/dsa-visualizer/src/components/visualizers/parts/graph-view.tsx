'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';
import { SVG_FILL, SVG_TEXT } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import type { Graph } from '@/lib/viz/graph';
import type { Tone } from '@/lib/viz/tones';

/** Drawing area in graph units. Narrow on purpose: it fits a phone at nearly full size. */
export const GRAPH_AREA = { width: 360, height: 320 };
const RADIUS = 17;

export type EdgeTone = Tone | 'faded';
const EDGE_COLOR: Record<EdgeTone, string> = {
  default: 'text-muted-foreground/60',
  active: 'text-viz-active',
  compare: 'text-viz-compare',
  swap: 'text-viz-swap',
  done: 'text-viz-done',
  pivot: 'text-viz-pivot',
  muted: 'text-muted-foreground/60',
  faded: 'text-border',
};

interface GraphViewProps {
  graph: Graph;
  directed?: boolean;
  label: string;
  nodeTone?: (id: number) => Tone | undefined;
  /** Small text beside the node, e.g. its distance. */
  nodeNote?: (id: number) => ReactNode;
  edgeTone?: (id: string) => EdgeTone | undefined;
  showWeights?: boolean;
  /** Presence of these handlers turns on editing. */
  onNodeClick?: (id: number) => void;
  onNodeMove?: (id: number, x: number, y: number) => void;
  onAreaClick?: (x: number, y: number) => void;
}

const clamp = (value: number, max: number) => Math.round(Math.max(RADIUS + 4, Math.min(max - RADIUS - 4, value)));

export function GraphView({ graph, directed = false, label, nodeTone, nodeNote, edgeTone, showWeights = true, onNodeClick, onNodeMove, onAreaClick }: GraphViewProps) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const at = new Map(graph.nodes.map((n) => [n.id, n]));

  const locate = (event: PointerEvent) => {
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return [clamp(point.x, GRAPH_AREA.width), clamp(point.y, GRAPH_AREA.height)] as const;
  };

  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${GRAPH_AREA.width} ${GRAPH_AREA.height}`}
      role="group"
      aria-label={label}
      className={cn('mx-auto block w-full max-w-[38rem] select-none', onAreaClick && 'cursor-crosshair')}
      onPointerUp={(event) => {
        // Edges and weights count as empty space, nodes do not.
        if (onAreaClick && !(event.target as Element).closest('[role=button]')) onAreaClick(...locate(event));
      }}
    >
      {graph.edges.map((edge) => {
        const a = at.get(edge.from)!;
        const b = at.get(edge.to)!;
        const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const [ux, uy] = [(b.x - a.x) / length, (b.y - a.y) / length];
        // Opposite arcs are drawn side by side.
        const twin = directed && graph.edges.some((e) => e.from === edge.to && e.to === edge.from);
        const shift = twin ? 6 : 0;
        const [ox, oy] = [-uy * shift, ux * shift];
        const tone = edgeTone?.(edge.id) ?? 'default';
        const tip = RADIUS + 2;
        const [ex, ey] = [b.x - ux * tip + ox, b.y - uy * tip + oy];
        // Off the midpoint, so that the labels of two crossing edges do not coincide.
        const mid = twin ? 0.38 : 0.45;
        const strong = tone !== 'default' && tone !== 'faded' && tone !== 'muted';
        return (
          <g key={edge.id} className={cn(EDGE_COLOR[tone], 'transition-colors motion-reduce:transition-none')}>
            <line
              x1={a.x + ox}
              y1={a.y + oy}
              x2={directed ? ex - ux * 5 : b.x + ox}
              y2={directed ? ey - uy * 5 : b.y + oy}
              strokeWidth={strong ? 4 : 2}
              strokeDasharray={tone === 'swap' ? '6 5' : undefined}
              stroke="currentColor"
            />
            {directed && (
              <polygon
                points={`${ex},${ey} ${ex - ux * 10 - uy * 5.5},${ey - uy * 10 + ux * 5.5} ${ex - ux * 10 + uy * 5.5},${ey - uy * 10 - ux * 5.5}`}
                fill="currentColor"
              />
            )}
            {showWeights && (
              <text
                x={a.x + (b.x - a.x) * mid + ox * 2}
                y={a.y + (b.y - a.y) * mid + oy * 2}
                dy="0.35em"
                textAnchor="middle"
                strokeWidth={6}
                className={cn('stroke-card font-mono text-[13px] font-semibold [paint-order:stroke]', tone === 'faded' ? 'fill-muted-foreground' : 'fill-foreground')}
              >
                {edge.weight}
              </text>
            )}
          </g>
        );
      })}
      {graph.nodes.map((node) => {
        const tone = nodeTone?.(node.id) ?? 'default';
        const note = nodeNote?.(node.id);
        const interactive = !!onNodeClick;
        return (
          <g
            key={node.id}
            transform={`translate(${node.x} ${node.y})`}
            {...(interactive && {
              role: 'button',
              tabIndex: 0,
              'aria-label': `Đỉnh ${node.label}`,
              className: 'cursor-pointer outline-none [&:focus-visible>circle]:stroke-ring [&:focus-visible>circle]:stroke-[4]',
              onKeyDown: (event: React.KeyboardEvent) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                onNodeClick(node.id);
              },
              onClick: () => {
                if (!drag.current?.moved) onNodeClick(node.id);
                drag.current = null;
              },
            })}
            {...(onNodeMove && {
              style: { touchAction: 'none' },
              onPointerDown: (event: PointerEvent<SVGGElement>) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { id: node.id, x: event.clientX, y: event.clientY, moved: false };
              },
              onPointerMove: (event: PointerEvent) => {
                const d = drag.current;
                if (d?.id !== node.id || !event.buttons) return;
                if (!d.moved && Math.hypot(event.clientX - d.x, event.clientY - d.y) < 6) return;
                d.moved = true;
                onNodeMove(node.id, ...locate(event));
              },
            })}
          >
            <circle r={RADIUS} strokeWidth={2} className={cn(SVG_FILL[tone], 'stroke-card transition-colors motion-reduce:transition-none')} />
            <text dy="0.35em" textAnchor="middle" className={cn(SVG_TEXT[tone], 'pointer-events-none font-mono text-sm font-bold')}>
              {node.label}
            </text>
            {note !== undefined && (
              <text y={-RADIUS - 6} textAnchor="middle" strokeWidth={4} className="pointer-events-none fill-foreground stroke-card font-mono text-xs font-semibold [paint-order:stroke]">
                {note}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
