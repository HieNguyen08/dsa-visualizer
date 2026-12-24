'use client';

import { useMemo, useState, type MouseEvent } from 'react';
import { MapPinPlus, RotateCcw, Shuffle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { HULL_COORD_MAX, HULL_DEMO, HULL_MAX_POINTS, generateHull, randomPoints, type HullAlgorithm, type HullPoint } from '@/lib/viz/convex-hull';
import { parseInteger } from '@/lib/viz/input';
import type { Tone } from '@/lib/viz/tones';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { cn } from '@/lib/utils';
import { codes } from './content/convex-hull';
import { ButtonRow, OpForm, RangeField, SelectField, SVG_FILL, VizLayout } from './kit';

const ALGORITHMS = [['graham', 'Graham Scan'], ['jarvis', 'Jarvis March (gói quà)'], ['quickhull', 'Quickhull']] as const;
const COMPLEXITY: Record<HullAlgorithm, string> = { graham: 'O(n log n)', jarvis: 'O(n·h)', quickhull: 'O(n log n), xấu O(n²)' };
const PAD = 12;
const VIEW = HULL_COORD_MAX + 2 * PAD;
const px = (x: number) => x + PAD;
const py = (y: number) => HULL_COORD_MAX - y + PAD;

export function ConvexHullVisualizer() {
  const [algorithm, setAlgorithm] = useState<HullAlgorithm>('graham');
  const [points, setPoints] = useState<HullPoint[]>(HULL_DEMO);
  const [count, setCount] = useState(12);
  const [notice, setNotice] = useState('');
  const steps = useMemo(() => generateHull(points, algorithm), [points, algorithm]);
  const player = useStepPlayer(steps);
  const { step } = player;
  const byId = new Map(step.points.map((p) => [p.id, p]));
  const hull = step.hull.map((id) => byId.get(id)!);

  const add = (x: number, y: number): string | undefined => {
    if (points.length >= HULL_MAX_POINTS) return `Đã đủ ${HULL_MAX_POINTS} điểm, hãy xóa bớt trước khi thêm.`;
    if (points.some((p) => p.x === x && p.y === y)) return `Đã có điểm tại (${x}, ${y}).`;
    setPoints([...points, { id: Math.max(0, ...points.map((p) => p.id)) + 1, x, y }]);
    return undefined;
  };
  const addByClick = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const clamp = (v: number) => Math.max(0, Math.min(HULL_COORD_MAX, Math.round(v)));
    const x = clamp(((event.clientX - box.left) / box.width) * VIEW - PAD);
    const y = clamp(HULL_COORD_MAX + PAD - ((event.clientY - box.top) / box.height) * VIEW);
    setNotice(add(x, y) ?? '');
  };
  const replace = (next: HullPoint[]) => {
    setNotice('');
    setPoints(next);
  };

  const tone = (id: number): Tone => {
    if (id === step.checking) return 'compare';
    if (id === step.candidate) return 'pivot';
    if (id === step.current) return 'active';
    if (step.hull.includes(id)) return 'done';
    return step.removed.includes(id) ? 'muted' : 'default';
  };
  const path = hull.map((p, i) => `${i === 0 ? 'M' : 'L'} ${px(p.x)} ${py(p.y)}`).join(' ') + (step.closed ? ' Z' : '');
  const line = (a: number | undefined, b: number | undefined, className: string) => {
    const p = a === undefined ? undefined : byId.get(a);
    const q = b === undefined ? undefined : byId.get(b);
    return p && q ? <line x1={px(p.x)} y1={py(p.y)} x2={px(q.x)} y2={py(q.y)} strokeWidth={1.2} strokeDasharray="3 2.5" className={className} /> : null;
  };

  return (
    <VizLayout
      player={player}
      code={codes[algorithm]}
      legend={[['done', 'Trên bao lồi'], ['active', 'Điểm hiện tại'], ['compare', 'Đang kiểm tra'], ['pivot', 'Ứng viên tốt nhất'], ['muted', 'Đã loại'], ['default', 'Chưa xét']]}
      stats={[
        ['Độ phức tạp', COMPLEXITY[algorithm]],
        ['Số điểm', step.points.length],
        [step.closed ? 'Đỉnh bao lồi' : 'Đỉnh tạm thời', step.hull.length],
        ['Số phép thử hướng', step.comparisons],
      ]}
      controls={
        <>
          <SelectField label="Thuật toán" value={algorithm} options={ALGORITHMS} onChange={setAlgorithm} />
          <OpForm
            title="Thêm điểm"
            fields={[{ name: 'x', label: 'x', placeholder: '50', numeric: true }, { name: 'y', label: 'y', placeholder: '120', numeric: true }]}
            hint={`Tọa độ nguyên từ 0 đến ${HULL_COORD_MAX}. Bạn cũng có thể bấm thẳng vào mặt phẳng.`}
            actions={[{
              label: 'Thêm điểm',
              icon: <MapPinPlus aria-hidden />,
              run: (v) => {
                const x = parseInteger(v.x, { min: 0, max: HULL_COORD_MAX, name: 'x' });
                if (!x.ok) return x.error;
                const y = parseInteger(v.y, { min: 0, max: HULL_COORD_MAX, name: 'y' });
                if (!y.ok) return y.error;
                setNotice('');
                return add(x.value, y.value);
              },
            }]}
          />
          <RangeField label="Số điểm ngẫu nhiên" value={count} min={3} max={HULL_MAX_POINTS} onChange={setCount} />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => replace(randomPoints(count))}>
              <Shuffle aria-hidden /> Điểm ngẫu nhiên
            </Button>
            <Button size="sm" variant="outline" onClick={() => replace([])}>
              <X aria-hidden /> Xóa hết
            </Button>
            <Button size="sm" variant="ghost" onClick={() => replace(HULL_DEMO)}>
              <RotateCcw aria-hidden /> Ví dụ ban đầu
            </Button>
          </ButtonRow>
        </>
      }
    >
      <svg
        viewBox={`0 0 ${VIEW} ${VIEW}`}
        role="img"
        aria-label={`Mặt phẳng với ${step.points.length} điểm: ${step.points.map((p) => `(${p.x}, ${p.y})`).join(', ')}. ${step.closed ? `Bao lồi có ${hull.length} đỉnh.` : ''}`}
        className="mx-auto block w-full max-w-lg cursor-crosshair touch-manipulation"
        onClick={addByClick}
      >
        <rect x={PAD} y={PAD} width={HULL_COORD_MAX} height={HULL_COORD_MAX} className="fill-background stroke-border" strokeWidth={0.8} />
        {[50, 100, 150].map((v) => (
          <g key={v} className="stroke-border" strokeWidth={0.5}>
            <line x1={px(v)} x2={px(v)} y1={PAD} y2={PAD + HULL_COORD_MAX} />
            <line y1={py(v)} y2={py(v)} x1={PAD} x2={PAD + HULL_COORD_MAX} />
          </g>
        ))}
        {[0, 100, 200].map((v) => (
          <text key={v} x={px(v)} y={VIEW - 3} textAnchor="middle" className="fill-muted-foreground font-mono text-[6px]">{v}</text>
        ))}
        {[100, 200].map((v) => (
          <text key={v} x={PAD - 2} y={py(v) + 2} textAnchor="end" className="fill-muted-foreground font-mono text-[6px]">{v}</text>
        ))}
        {hull.length > 1 && <path d={path} strokeWidth={1.6} strokeLinejoin="round" className={cn('stroke-viz-done', step.closed ? 'fill-viz-done/15' : 'fill-none')} />}
        {step.segment && line(step.segment[0], step.segment[1], 'stroke-viz-active')}
        {line(step.current, step.candidate, 'stroke-viz-pivot')}
        {line(step.current, step.checking, 'stroke-viz-compare')}
        {step.points.map((p) => {
          const t = tone(p.id);
          return (
            <g key={p.id}>
              <circle cx={px(p.x)} cy={py(p.y)} r={t === 'default' || t === 'muted' ? 3 : 4} strokeWidth={0.8} className={cn(t === 'muted' ? 'stroke-muted-foreground' : 'stroke-background', SVG_FILL[t])}>
                <title>{`(${p.x}, ${p.y})`}</title>
              </circle>
              <text x={px(p.x) + 5} y={py(p.y) - 4} className="pointer-events-none fill-foreground font-mono text-[7px] font-semibold">P{p.id}</text>
            </g>
          );
        })}
      </svg>
      <p aria-live="polite" className={cn('mt-2 text-center text-xs', notice ? 'font-medium text-destructive' : 'text-muted-foreground')}>
        {notice || (step.order ? `Thứ tự theo góc: ${step.order.map((id) => `P${id}`).join(', ')}` : 'Bấm vào mặt phẳng để thêm điểm.')}
      </p>
    </VizLayout>
  );
}
