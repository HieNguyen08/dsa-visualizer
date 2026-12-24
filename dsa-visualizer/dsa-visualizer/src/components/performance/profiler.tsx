'use client';

import { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { CodeBlock } from '@/components/ai/code-block';
import { CodeEditor } from '@/components/playground/code-editor';
import { NativeSelect } from '@/components/community/native-select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { runInSandbox } from '@/lib/runner/client';
import {
  BENCHMARKS,
  bestGrowth,
  buildProfileCode,
  buildProfileInputs,
  CUSTOM_STARTER,
  formatMs,
  GROWTHS,
  INPUT_KINDS,
  neighbours,
  PROFILE_ENTRY,
  PROFILE_TIMEOUT_MS,
  readMeasurement,
  SIZES,
  type Growth,
  type InputKind,
  type Measurement,
} from '@/lib/runner/profiler';
import { GrowthChart } from './growth-chart';

const CUSTOM = 'custom';
const CUSTOM_SIZES = {
  quadratic: 'Nhỏ, đến 4.000 (cho O(n²))',
  linear: 'Lớn, đến 64.000 (cho O(n), O(n log n))',
};
// The exponential curve only makes sense at tiny n, where the others are all noise.
const POLYNOMIAL: Growth[] = ['constant', 'log', 'linear', 'nlogn', 'quadratic', 'cubic'];
const GROUPS = [...new Set(BENCHMARKS.map((b) => b.group))];

interface Result {
  title: string;
  points: Measurement[];
  sizes: number[];
  expected?: Growth;
}

export function Profiler() {
  const [selected, setSelected] = useState(BENCHMARKS[0].id);
  const [input, setInput] = useState<InputKind>('random');
  const [customCode, setCustomCode] = useState(CUSTOM_STARTER);
  const [customSize, setCustomSize] = useState<keyof typeof CUSTOM_SIZES>('quadratic');
  const [result, setResult] = useState<Result | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const run = useRef<AbortController | null>(null);
  useEffect(() => () => run.current?.abort(), []);

  const benchmark = BENCHMARKS.find((b) => b.id === selected);
  const kinds = benchmark ? (Object.keys(benchmark.expected) as InputKind[]) : [];
  const kind = kinds.includes(input) ? input : 'random';
  const running = progress !== null;

  async function measure() {
    if (running) return;
    const controller = new AbortController();
    run.current = controller;
    const expected = benchmark?.expected[kind];
    const sizes = SIZES[expected ?? customSize];
    const title = benchmark ? benchmark.title + (kinds.length > 1 ? `, dữ liệu ${INPUT_KINDS[kind].toLowerCase()}` : '') : 'Hàm của bạn';
    const points: Measurement[] = [];
    setError('');
    setResult(null);
    setProgress(0);
    try {
      const outcome = await runInSandbox({
        code: buildProfileCode(benchmark?.code ?? customCode),
        entry: PROFILE_ENTRY,
        inputs: buildProfileInputs(sizes, benchmark?.args ?? 'array', kind),
        timeoutMs: PROFILE_TIMEOUT_MS,
        signal: controller.signal,
        onResult: (r) => {
          const point = readMeasurement(r, sizes);
          if (point) {
            points.push(point);
            setResult({ title, points: [...points], sizes, expected });
          }
          setProgress((r.index + 1) / (sizes.length + 1));
        },
      });
      const failure = outcome.fatal ?? outcome.results.find((r) => r.error)?.error;
      if (failure) setError(failure);
      else if (outcome.timedOutAt !== undefined) {
        setError(
          points.length
            ? `Đã dừng ở n = ${sizes[points.length].toLocaleString('vi')} vì chạy quá lâu.`
            : 'Đã dừng vì chạy quá lâu ngay từ cỡ dữ liệu đầu tiên.',
        );
      }
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Không đo được.');
    } finally {
      setProgress(null);
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <div className="space-y-5 rounded-lg border bg-card p-5">
        <div className="space-y-1.5">
          <Label htmlFor="benchmark">Thuật toán</Label>
          <select
            id="benchmark"
            value={selected}
            disabled={running}
            onChange={(e) => setSelected(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {GROUPS.map((group) => (
              <optgroup key={group} label={group}>
                {BENCHMARKS.filter((b) => b.group === group).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </optgroup>
            ))}
            <option value={CUSTOM}>Hàm của bạn...</option>
          </select>
        </div>
        {kinds.length > 1 && (
          <div className="space-y-1.5">
            <Label htmlFor="input-kind">Dữ liệu vào</Label>
            <NativeSelect
              id="input-kind"
              className="w-full"
              options={INPUT_KINDS}
              value={kind}
              disabled={running}
              onChange={(e) => setInput(e.target.value as InputKind)}
            />
          </div>
        )}
        {!benchmark && (
          <div className="space-y-1.5">
            <Label htmlFor="custom-size">Cỡ dữ liệu</Label>
            <NativeSelect
              id="custom-size"
              className="w-full"
              options={CUSTOM_SIZES}
              value={customSize}
              disabled={running}
              onChange={(e) => setCustomSize(e.target.value as keyof typeof CUSTOM_SIZES)}
            />
          </div>
        )}
        {benchmark?.note && <p className="text-sm text-muted-foreground">{benchmark.note}</p>}
        {running ? (
          <div className="space-y-3">
            <Progress value={progress * 100} aria-label="Tiến độ đo" className="h-2" />
            <Button variant="outline" className="w-full" onClick={() => run.current?.abort()}>
              <Square aria-hidden /> Dừng
            </Button>
          </div>
        ) : (
          <Button className="w-full" onClick={measure}>
            <Play aria-hidden /> Đo
          </Button>
        )}
      </div>

      <div className="min-w-0 space-y-6">
        <p className="sr-only" role="status">
          {running ? 'Đang đo' : result ? `Đã đo xong ${result.title}` : ''}
        </p>
        {error && (
          <p role="alert" className="rounded-lg border border-destructive/50 bg-card p-4 text-sm text-destructive">
            {error}
          </p>
        )}
        {result ? (
          <ResultView result={result} done={!running} />
        ) : (
          <div className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
            {running ? 'Đang làm nóng trình biên dịch của trình duyệt...' : 'Chọn thuật toán rồi bấm Đo để xem thời gian chạy thật trên máy của bạn.'}
          </div>
        )}
        {benchmark ? (
          <details className="rounded-lg border bg-card">
            <summary className="cursor-pointer px-5 py-3 font-semibold">Mã được đo</summary>
            <div className="border-t p-4">
              <CodeBlock code={benchmark.code} language="javascript" />
            </div>
          </details>
        ) : (
          <CodeEditor label="Hàm cần đo" value={customCode} onChange={setCustomCode} onRun={measure} />
        )}
      </div>
    </div>
  );
}

function ResultView({ result: { title, points, sizes, expected }, done }: { result: Result; done: boolean }) {
  const candidates = expected === 'exponential' ? (['linear', 'quadratic', 'exponential'] as Growth[]) : POLYNOMIAL;
  const best = points.length >= 3 ? bestGrowth(points, candidates) : undefined;
  const center = expected ?? best;

  return (
    <section className="rounded-lg border bg-card p-5" aria-label="Kết quả đo">
      <h2 className="text-lg font-semibold">{title}</h2>
      {done && best && (
        <p className="mt-1 mb-4">
          Khớp nhất với <strong>{GROWTHS[best].label}</strong>
          {expected &&
            (best === expected
              ? ', đúng như lý thuyết.'
              : `, trong khi lý thuyết là ${GROWTHS[expected].label}. Hai đường này gần nhau, và bộ nhớ đệm, bộ thu gom rác hay tiến trình khác đều làm lệch số đo. Hãy thử đo lại.`)}
        </p>
      )}
      {center && points.length >= 3 ? (
        <GrowthChart points={points} curves={neighbours(center, candidates)} />
      ) : (
        <p className="py-6 text-sm text-muted-foreground">
          {done ? 'Cần ít nhất 3 cỡ dữ liệu để vẽ biểu đồ.' : `Đã đo ${points.length}/${sizes.length} cỡ dữ liệu...`}
        </p>
      )}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-right whitespace-nowrap text-muted-foreground">
              <th className="py-2 pr-4 text-left font-medium">n</th>
              <th className="py-2 pr-4 font-medium">Trung vị</th>
              <th className="py-2 pr-4 font-medium">So với dòng trên</th>
              <th className="py-2 pr-4 font-medium">Nhanh nhất</th>
              <th className="py-2 pr-4 font-medium">Chậm nhất</th>
              <th className="py-2 font-medium">Số lần gọi</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p, i) => (
              <tr key={p.n} className="border-b text-right whitespace-nowrap tabular-nums last:border-0">
                <td className="py-2 pr-4 text-left">{p.n.toLocaleString('vi')}</td>
                <td className="py-2 pr-4 font-medium">{formatMs(p.ms)}</td>
                <td className="py-2 pr-4">
                  {i > 0 && points[i - 1].ms > 0
                    ? `× ${(p.ms / points[i - 1].ms).toLocaleString('vi', { maximumFractionDigits: 2 })}`
                    : ''}
                </td>
                <td className="py-2 pr-4">{formatMs(p.min)}</td>
                <td className="py-2 pr-4">{formatMs(p.max)}</td>
                <td className="py-2">{p.calls.toLocaleString('vi')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
