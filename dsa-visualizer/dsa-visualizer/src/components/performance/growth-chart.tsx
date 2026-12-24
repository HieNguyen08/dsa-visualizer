'use client';

import { useState } from 'react';
import { fitGrowth, formatMs, GROWTHS, type Growth, type Measurement } from '@/lib/runner/profiler';

const WIDTH = 720;
const HEIGHT = 340;
const MARGIN = { top: 12, right: 16, bottom: 40, left: 68 };
const DASHES = ['2 5', '9 5', '14 4 2 4'];
const CURVE_STEPS = 60;

function niceStep(max: number, count: number) {
  const raw = max / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
}

interface Props {
  points: Measurement[];
  curves: Growth[];
}

export function GrowthChart({ points, curves }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const innerWidth = WIDTH - MARGIN.left - MARGIN.right;
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const maxN = points[points.length - 1].n;
  const minN = points[0].n;

  const step = niceStep(Math.max(...points.map((p) => p.ms)) * 1.15 || 1, 4);
  const ticks = Array.from({ length: 5 }, (_, i) => i * step).filter((t, i) => i === 0 || t - step < Math.max(...points.map((p) => p.ms)) * 1.15);
  const maxMs = ticks[ticks.length - 1];
  const x = (n: number) => MARGIN.left + ((n - minN) / (maxN - minN)) * innerWidth;
  const y = (ms: number) => MARGIN.top + innerHeight - (ms / maxMs) * innerHeight;

  const theory = curves.map((growth, i) => {
    const { scale } = fitGrowth(points, growth);
    const at = (n: number) => scale * GROWTHS[growth].f(n);
    const path = Array.from({ length: CURVE_STEPS + 1 }, (_, k) => {
      const n = minN + ((maxN - minN) * k) / CURVE_STEPS;
      return `${k ? 'L' : 'M'}${x(n).toFixed(1)},${y(at(n)).toFixed(1)}`;
    }).join('');
    return { growth, at, path, dash: DASHES[i % DASHES.length] };
  });

  const shown = active === null ? null : points[active];

  return (
    <figure>
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <li className="flex items-center gap-2">
          <svg width="28" height="10" aria-hidden>
            <line x1="0" x2="28" y1="5" y2="5" className="stroke-viz-active" strokeWidth="2" />
            <circle cx="14" cy="5" r="4" className="fill-viz-active" />
          </svg>
          Đo được
        </li>
        {theory.map(({ growth, dash }) => (
          <li key={growth} className="flex items-center gap-2 text-muted-foreground">
            <svg width="28" height="10" aria-hidden>
              <line x1="0" x2="28" y1="5" y2="5" className="stroke-muted-foreground" strokeWidth="1.5" strokeDasharray={dash} />
            </svg>
            {GROWTHS[growth].label}
          </li>
        ))}
      </ul>
      <div className="relative">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full text-[13px] max-sm:text-[22px]"
          role="img"
          aria-label={`Thời gian một lần gọi tăng từ ${formatMs(points[0].ms)} khi n = ${minN} lên ${formatMs(points[points.length - 1].ms)} khi n = ${maxN}`}
          onPointerLeave={() => setActive(null)}
        >
          <defs>
            <clipPath id="growth-plot">
              <rect x={MARGIN.left - 6} y={MARGIN.top - 6} width={innerWidth + 12} height={innerHeight + 12} />
            </clipPath>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y(t)} y2={y(t)} className="stroke-border" />
              <text x={MARGIN.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground">
                {t === 0 ? '0' : formatMs(t)}
              </text>
            </g>
          ))}
          {points.map((p, i) => {
            // Early sizes sit close together, so only label those with room.
            const crowded = i > 0 && i < points.length - 1 && (x(p.n) - x(points[i - 1].n) < 70 || x(maxN) - x(p.n) < 70);
            if (crowded) return null;
            return (
              <text key={p.n} x={x(p.n)} y={HEIGHT - 16} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} className="fill-muted-foreground">
                {i === 0 ? 'n = ' : ''}
                {p.n.toLocaleString('vi')}
              </text>
            );
          })}
          <g clipPath="url(#growth-plot)">
            {theory.map(({ growth, path, dash }) => (
              <path key={growth} d={path} fill="none" className="stroke-muted-foreground" strokeWidth="1.5" strokeDasharray={dash} />
            ))}
            {shown && <line x1={x(shown.n)} x2={x(shown.n)} y1={MARGIN.top} y2={MARGIN.top + innerHeight} className="stroke-foreground/40" />}
            <path
              d={points.map((p, i) => `${i ? 'L' : 'M'}${x(p.n)},${y(p.ms)}`).join('')}
              fill="none"
              strokeWidth="2"
              strokeLinejoin="round"
              className="stroke-viz-active"
            />
            {points.map((p, i) => (
              <circle key={p.n} cx={x(p.n)} cy={y(p.ms)} r={i === active ? 6 : 4.5} strokeWidth="2" className="fill-viz-active stroke-card" />
            ))}
          </g>
          {points.map((p, i) => {
            const left = i === 0 ? MARGIN.left - 8 : (x(points[i - 1].n) + x(p.n)) / 2;
            const right = i === points.length - 1 ? WIDTH : (x(p.n) + x(points[i + 1].n)) / 2;
            return (
              <rect
                key={p.n}
                x={left}
                y={0}
                width={right - left}
                height={HEIGHT}
                fill="transparent"
                onPointerEnter={() => setActive(i)}
                onPointerDown={() => setActive(i)}
              />
            );
          })}
        </svg>
        {shown && (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-md border bg-popover px-3 py-2 text-xs whitespace-nowrap text-popover-foreground shadow-md"
            style={
              x(shown.n) > WIDTH / 2
                ? { right: `${100 - (x(shown.n) / WIDTH) * 100 + 2}%` }
                : { left: `${(x(shown.n) / WIDTH) * 100 + 2}%` }
            }
          >
            <p className="mb-1 text-muted-foreground">n = {shown.n.toLocaleString('vi')}</p>
            <p>
              <strong>{formatMs(shown.ms)}</strong> đo được
            </p>
            {theory.map(({ growth, at }) => (
              <p key={growth}>
                <strong>{formatMs(at(shown.n))}</strong> {GROWTHS[growth].label}
              </p>
            ))}
          </div>
        )}
      </div>
      <figcaption className="mt-2 text-sm text-muted-foreground">
        Thời gian trung vị của một lần gọi. Mỗi đường lý thuyết được nhân một hệ số để khớp nhất với số đo, nên hãy so
        hình dạng chứ không so độ cao.
      </figcaption>
    </figure>
  );
}
