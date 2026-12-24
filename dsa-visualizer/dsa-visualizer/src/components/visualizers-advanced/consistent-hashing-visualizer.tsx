'use client';

import { KeyRound, RotateCcw, Search, Server, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  MAX_KEYS, MAX_NAME_LENGTH, MAX_SERVERS, RING_SIZE, addServer, angleOf, buildRing, lookupKey, removeKey, removeServer, ringDemo, ringInit, setReplicas,
} from '@/lib/viz/consistent-hashing';
import { cn } from '@/lib/utils';
import { code } from './content/consistent-hashing';
import { ButtonRow, OpForm, RangeField, VizLayout } from './kit';
import { useOperations } from './stage';

const SIZE = 340;
const C = SIZE / 2;
const RING = 132;
const KEY_RADIUS = 98;

/** One entry per server slot. Every server also carries its number, so colour is never the only cue. */
const PALETTE = [
  { fill: 'fill-sky-700', mark: 'fill-sky-700 dark:fill-sky-400', stroke: 'stroke-sky-600 dark:stroke-sky-500', bg: 'bg-sky-700' },
  { fill: 'fill-orange-700', mark: 'fill-orange-700 dark:fill-orange-400', stroke: 'stroke-orange-600 dark:stroke-orange-500', bg: 'bg-orange-700' },
  { fill: 'fill-emerald-700', mark: 'fill-emerald-700 dark:fill-emerald-400', stroke: 'stroke-emerald-600 dark:stroke-emerald-500', bg: 'bg-emerald-700' },
  { fill: 'fill-fuchsia-700', mark: 'fill-fuchsia-700 dark:fill-fuchsia-400', stroke: 'stroke-fuchsia-600 dark:stroke-fuchsia-500', bg: 'bg-fuchsia-700' },
  { fill: 'fill-yellow-800', mark: 'fill-yellow-800 dark:fill-yellow-400', stroke: 'stroke-yellow-600 dark:stroke-yellow-500', bg: 'bg-yellow-800' },
  { fill: 'fill-indigo-700', mark: 'fill-indigo-700 dark:fill-indigo-400', stroke: 'stroke-indigo-600 dark:stroke-indigo-400', bg: 'bg-indigo-700' },
  { fill: 'fill-red-700', mark: 'fill-red-700 dark:fill-red-400', stroke: 'stroke-red-600 dark:stroke-red-500', bg: 'bg-red-700' },
  { fill: 'fill-slate-600', mark: 'fill-slate-600 dark:fill-slate-400', stroke: 'stroke-slate-500 dark:stroke-slate-400', bg: 'bg-slate-600' },
];

/** 0° at the top, clockwise. Rounded so server and browser print identical markup. */
function point(angle: number, radius: number) {
  const rad = (angle / RING_SIZE) * 2 * Math.PI;
  const round = (v: number) => Math.round(v * 100) / 100;
  return { x: round(C + radius * Math.sin(rad)), y: round(C - radius * Math.cos(rad)) };
}

function arc(from: number, to: number, radius: number) {
  const sweep = (to - from + RING_SIZE) % RING_SIZE || RING_SIZE;
  const a = point(from, radius);
  if (sweep === RING_SIZE) {
    const half = point(from + RING_SIZE / 2, radius);
    return `M ${a.x} ${a.y} A ${radius} ${radius} 0 1 1 ${half.x} ${half.y} A ${radius} ${radius} 0 1 1 ${a.x} ${a.y}`;
  }
  const b = point(to, radius);
  return `M ${a.x} ${a.y} A ${radius} ${radius} 0 ${sweep > RING_SIZE / 2 ? 1 : 0} 1 ${b.x} ${b.y}`;
}

export function ConsistentHashingVisualizer() {
  const { player, last, run } = useOperations(ringDemo);
  const { step } = player;
  const { state, owners } = step;
  const ring = buildRing(state);
  const color = new Map(state.servers.map((s) => [s.name, s.color]));
  const load = (name: string) => state.keys.filter((k) => owners[k] === name);
  const loads = state.servers.map((s) => load(s.name).length);
  const activeNode = step.activeNode && ring.find((n) => n.server === step.activeNode!.server && n.replica === step.activeNode!.replica);

  const name = (raw: string, label: string): string | { value: string } => {
    const value = raw.trim();
    if (!value) return `${label} không được để trống.`;
    return value.length > MAX_NAME_LENGTH ? `${label} dài tối đa ${MAX_NAME_LENGTH} ký tự.` : { value };
  };
  const shorten = (key: string) => (key.length > 9 ? `${key.slice(0, 8)}…` : key);

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[
        [<span key="n" className="flex size-4 items-center justify-center rounded-full bg-viz-default font-mono text-[10px] text-viz-foreground">1</span>, 'Nút ảo, số là máy chủ'],
        [<span key="k" className="size-2.5 rotate-45 bg-viz-default" />, 'Khóa, cùng màu với máy chủ giữ nó'],
        [<span key="m" className="size-3 rounded-sm border-2 border-viz-swap" />, 'Khóa vừa chuyển máy chủ'],
        [<span key="a" className="size-3 rounded-full border-2 border-viz-active" />, 'Đang xét'],
      ]}
      stats={[
        ['Máy chủ', state.servers.length],
        ['Nút trên vòng', ring.length],
        ['Số khóa', state.keys.length],
        ['Khóa vừa chuyển', step.moved.length],
        ['Nếu dùng hash mod N', step.modMoved === undefined ? '–' : `chuyển ${step.modMoved}`],
        ['Tải ít nhất / nhiều nhất', loads.length ? `${Math.min(...loads)} / ${Math.max(...loads)}` : '–'],
      ]}
      controls={
        <>
          <OpForm
            title="Máy chủ"
            fields={[{ name: 'server', label: 'Tên máy chủ', placeholder: 'Tên, ví dụ Server E', maxLength: 30 }]}
            hint={`Tối đa ${MAX_SERVERS} máy chủ, tên tối đa ${MAX_NAME_LENGTH} ký tự.`}
            actions={[{
              label: 'Thêm máy chủ',
              icon: <Server aria-hidden />,
              run: (v) => {
                const n = name(v.server, 'Tên máy chủ');
                if (typeof n === 'string') return n;
                if (last.state.servers.some((s) => s.name === n.value)) return `Đã có máy chủ "${n.value}".`;
                if (last.state.servers.length >= MAX_SERVERS) return `Tối đa ${MAX_SERVERS} máy chủ, hãy xóa bớt trước khi thêm.`;
                run(addServer(last.state, n.value));
              },
            }]}
          />
          <OpForm
            title="Khóa"
            fields={[{ name: 'key', label: 'Khóa', placeholder: 'Khóa, ví dụ user42', maxLength: 30 }]}
            hint={`Tối đa ${MAX_KEYS} khóa, mỗi khóa tối đa ${MAX_NAME_LENGTH} ký tự.`}
            actions={[
              {
                label: 'Thêm khóa',
                icon: <KeyRound aria-hidden />,
                run: (v) => {
                  const n = name(v.key, 'Khóa');
                  if (typeof n === 'string') return n;
                  if (last.state.keys.includes(n.value)) return `Khóa "${n.value}" đã có, hãy dùng "Tra khóa".`;
                  if (last.state.keys.length >= MAX_KEYS) return `Tối đa ${MAX_KEYS} khóa, hãy xóa bớt trước khi thêm.`;
                  run(lookupKey(last.state, n.value, 'add-key'));
                },
              },
              {
                label: 'Tra khóa',
                icon: <Search aria-hidden />,
                run: (v) => {
                  const n = name(v.key, 'Khóa');
                  if (typeof n === 'string') return n;
                  run(lookupKey(last.state, n.value));
                },
              },
            ]}
          />
          <RangeField label="Nút ảo mỗi máy chủ" value={last.state.replicas} min={1} max={5} onChange={(r) => run(setReplicas(last.state, r))} />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(ringInit({ servers: [], replicas: last.state.replicas, keys: [] }))}>
              <X aria-hidden /> Xóa hết
            </Button>
            <Button size="sm" variant="ghost" onClick={() => run(ringDemo())}>
              <RotateCcw aria-hidden /> Chạy ví dụ
            </Button>
          </ButtonRow>
        </>
      }
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_17rem]">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={`Vòng băm với ${state.servers.length} máy chủ và ${state.keys.length} khóa. ${state.keys.map((k) => `${k} thuộc ${owners[k] || 'chưa có máy chủ'}`).join(', ')}.`}
          className="mx-auto block w-full max-w-md self-start"
        >
          <circle cx={C} cy={C} r={RING} strokeWidth={8} className="fill-none stroke-muted" />
          {ring.map((n, i) => (
            <path key={`${n.server}-${n.replica}`} d={arc(ring[(i + ring.length - 1) % ring.length].angle, n.angle, RING)} strokeWidth={8} className={cn('fill-none', PALETTE[color.get(n.server)!].stroke)} />
          ))}
          {[0, 90, 180, 270].map((a) => {
            const p = point(a, 160);
            return <text key={a} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" className="fill-muted-foreground font-mono text-[10px]">{a}°</text>;
          })}
          {step.activeKey && activeNode && (() => {
            const from = angleOf(step.activeKey);
            return <path d={arc(from, activeNode.angle === from ? from + 1 : activeNode.angle, 112)} strokeWidth={2} strokeDasharray="5 4" className="fill-none stroke-viz-active" />;
          })()}
          {state.keys.map((k) => {
            const p = point(angleOf(k), KEY_RADIUS);
            const left = p.x < C;
            const active = k === step.activeKey;
            const moved = step.moved.includes(k);
            const owner = color.get(owners[k]);
            return (
              <g key={k}>
                {(active || moved) && <circle cx={p.x} cy={p.y} r={10} strokeWidth={2.5} className={cn('fill-none', active ? 'stroke-viz-active' : 'stroke-viz-swap')} />}
                <rect x={p.x - 5} y={p.y - 5} width={10} height={10} transform={`rotate(45 ${p.x} ${p.y})`} className={owner === undefined ? 'fill-viz-muted' : PALETTE[owner].mark} />
                {(active || moved) && (
                  <text x={p.x + (left ? 15 : -15)} y={p.y} textAnchor={left ? 'start' : 'end'} dominantBaseline="central" className="fill-foreground font-mono text-[11px] font-semibold">{shorten(k)}</text>
                )}
              </g>
            );
          })}
          {step.activeKey && !state.keys.includes(step.activeKey) && (() => {
            const p = point(angleOf(step.activeKey), KEY_RADIUS);
            return <circle cx={p.x} cy={p.y} r={6} strokeWidth={2.5} className="fill-background stroke-viz-active" />;
          })()}
          {ring.map((n) => {
            const p = point(n.angle, RING);
            const active = n === activeNode || (!activeNode && n.server === step.activeServer);
            return (
              <g key={`${n.server}-${n.replica}`}>
                {active && <circle cx={p.x} cy={p.y} r={14} strokeWidth={2.5} className="fill-none stroke-viz-active" />}
                <circle cx={p.x} cy={p.y} r={10} strokeWidth={1.5} className={cn('stroke-card', PALETTE[color.get(n.server)!].fill)} />
                <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" className="fill-white font-mono text-[11px] font-bold">{color.get(n.server)! + 1}</text>
              </g>
            );
          })}
        </svg>
        <div className="min-w-0 space-y-3">
          <h3 className="text-sm font-medium">Khóa của từng máy chủ</h3>
          {state.servers.length === 0 && <p className="text-sm text-muted-foreground">Chưa có máy chủ. Khóa chưa thuộc về nơi nào.</p>}
          <ul className="space-y-2">
            {state.servers.map((s) => (
              <li key={s.name} className="rounded-lg border p-2.5">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-xs text-white', PALETTE[s.color].bg)}>{s.color + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  <span className="text-xs font-normal text-muted-foreground">{load(s.name).length} khóa</span>
                  <IconButton label={`Xóa máy chủ ${s.name}`} onClick={() => last.state.servers.some((x) => x.name === s.name) && run(removeServer(last.state, s.name))} />
                </div>
                <KeyList keys={load(s.name)} moved={step.moved} onRemove={(k) => last.state.keys.includes(k) && run(removeKey(last.state, k))} />
              </li>
            ))}
          </ul>
          {state.servers.length === 0 && <KeyList keys={state.keys} moved={[]} onRemove={(k) => run(removeKey(last.state, k))} />}
        </div>
      </div>
    </VizLayout>
  );
}

function KeyList({ keys, moved, onRemove }: { keys: string[]; moved: string[]; onRemove: (key: string) => void }) {
  if (keys.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {keys.map((k) => (
        <li key={k} className={cn('flex items-center gap-0.5 rounded border pl-1.5 font-mono text-xs', moved.includes(k) && 'border-viz-swap ring-1 ring-viz-swap')}>
          {k}
          <IconButton label={`Xóa khóa ${k}`} onClick={() => onRemove(k)} />
        </li>
      ))}
    </ul>
  );
}

const IconButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
    <X aria-hidden className="size-3.5" />
  </button>
);
