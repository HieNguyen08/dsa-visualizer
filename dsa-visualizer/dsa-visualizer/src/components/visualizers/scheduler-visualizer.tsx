'use client';

import { useMemo, useState } from 'react';
import { Plus, RotateCcw, Shuffle, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ButtonRow, FILL, OpForm, RangeField, SelectField } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import { parseInteger, randomInt } from '@/lib/viz/input';
import { JOB_LIMITS, schedule, SCHEDULER_CODE, SCHEDULER_IDS, SCHEDULERS, type Job, type SchedulerId, type Slice } from '@/lib/viz/scheduler';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { Panel, StepLog, Workbench } from './parts/workbench';

const SAMPLE: Job[] = [
  { id: 1, name: 'Báo cáo', arrival: 0, duration: 7, priority: 2 },
  { id: 2, name: 'Email', arrival: 1, duration: 3, priority: 3 },
  { id: 3, name: 'Thanh toán', arrival: 2, duration: 4, priority: 5 },
  { id: 4, name: 'Thông báo', arrival: 4, duration: 1, priority: 4 },
];
const decimal = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

/** `compare` adds the side-by-side table of all four strategies. */
export function SchedulerVisualizer({ compare = false }: { compare?: boolean }) {
  const [id, setId] = useState<SchedulerId>('fifo');
  const [quantum, setQuantum] = useState(2);
  const [jobs, setJobs] = useState(SAMPLE);
  const result = useMemo(() => schedule(id, jobs, quantum), [id, jobs, quantum]);
  const player = useStepPlayer(result.steps, { initialSpeed: 2 });
  const { step } = player;
  const info = SCHEDULERS[id];
  const nameOf = (jobId: number) => jobs.find((j) => j.id === jobId)?.name ?? '';
  const completed = new Set(step.completed);

  const add = (job: Omit<Job, 'id'>) => setJobs([...jobs, { ...job, id: Math.max(0, ...jobs.map((j) => j.id)) + 1 }]);
  const full = jobs.length >= JOB_LIMITS.count ? `Tối đa ${JOB_LIMITS.count} việc.` : undefined;

  return (
    <Workbench
      player={player}
      code={SCHEDULER_CODE[id]}
      legend={[
        ['active', 'Đang chạy'],
        ['default', 'Đang chờ / đã chạy một phần'],
        ['done', 'Hoàn thành'],
      ]}
      stats={[
        ['Thời điểm', step.time],
        ['Chờ trung bình', player.isLast ? decimal(result.summary.waiting) : '…'],
        ['Phản hồi trung bình', player.isLast ? decimal(result.summary.response) : '…'],
        ['Hoàn thành trung bình', player.isLast ? decimal(result.summary.turnaround) : '…'],
        ['Thông lượng', player.isLast ? `${decimal(result.summary.throughput)} việc/đv` : '…'],
      ]}
      controls={
        <>
          <SelectField label="Thuật toán lập lịch" value={id} options={SCHEDULER_IDS.map((key) => [key, SCHEDULERS[key].name] as const)} onChange={setId} />
          <div className="space-y-1 text-sm leading-relaxed text-muted-foreground">
            <p>{info.note}</p>
            <p>
              <span className="font-medium text-foreground">Ưu điểm:</span> {info.pros}
            </p>
            <p>
              <span className="font-medium text-foreground">Hạn chế:</span> {info.cons}
            </p>
          </div>
          {id === 'rr' && <RangeField label="Quantum" value={quantum} min={1} max={JOB_LIMITS.quantum} onChange={setQuantum} />}
          <JobForm full={full} onAdd={add} suggested={`Việc ${Math.max(0, ...jobs.map((j) => j.id)) + 1}`} />
          <ButtonRow>
            <Button size="sm" variant="outline" disabled={!!full} onClick={() => add({ name: `Việc ${Math.max(0, ...jobs.map((j) => j.id)) + 1}`, arrival: randomInt(0, 12), duration: randomInt(1, 8), priority: randomInt(1, 5) })}>
              <Shuffle /> Việc ngẫu nhiên
            </Button>
            <Button size="sm" variant="outline" onClick={() => setJobs(SAMPLE)}>
              <RotateCcw /> Mẫu
            </Button>
            <Button size="sm" variant="outline" onClick={() => setJobs([])}>
              <Trash2 /> Xóa hết
            </Button>
          </ButtonRow>
        </>
      }
      aside={
        <>
          {compare && <Comparison jobs={jobs} quantum={quantum} current={id} onPick={setId} />}
          <StepLog steps={result.steps} player={player} />
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <div>
            <h3 className="mb-1.5 text-sm font-medium">Máy chủ</h3>
            <div className={cn('flex h-12 items-center justify-center rounded-lg px-2 font-mono text-sm font-semibold', step.running === null ? 'border border-dashed text-muted-foreground' : FILL.active)}>
              <span className="truncate">{step.running === null ? 'rảnh' : nameOf(step.running)}</span>
            </div>
          </div>
          <div className="min-w-0">
            <h3 className="mb-1.5 text-sm font-medium">Hàng đợi</h3>
            <ol className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-lg border bg-muted/30 p-1.5">
              {step.queue.map((jobId, i) => (
                <li key={jobId} className={cn('rounded-md px-2.5 py-1.5 text-sm font-medium', FILL.default)}>
                  {i + 1}. {nameOf(jobId)} ({step.remaining[jobId]})
                </li>
              ))}
              {step.queue.length === 0 && <li className="px-2 text-sm text-muted-foreground">trống</li>}
            </ol>
          </div>
        </div>
        {jobs.length > 0 && <Gantt jobs={jobs} slices={step.slices} time={step.time} makespan={result.summary.makespan} completed={completed} />}
        {jobs.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm tabular-nums">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b [&>th]:pb-2 [&>th]:pr-3 [&>th]:font-medium">
                  <th>Việc</th>
                  <th>Đến</th>
                  <th>Cần</th>
                  <th>Ưu tiên</th>
                  <th>Còn lại</th>
                  <th>Chờ</th>
                  <th>Phản hồi</th>
                  <th>Xong lúc</th>
                  <th aria-label="Xóa" />
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => {
                  const metrics = completed.has(job.id) ? result.metrics[job.id] : null;
                  return (
                    <tr key={job.id} className="border-b last:border-0 [&>td]:py-1 [&>td]:pr-3">
                      <td className="max-w-32 truncate font-medium">{job.name}</td>
                      <td>{job.arrival}</td>
                      <td>{job.duration}</td>
                      <td>{job.priority}</td>
                      <td>{step.remaining[job.id]}</td>
                      <td>{metrics?.waiting ?? '…'}</td>
                      <td>{metrics?.response ?? '…'}</td>
                      <td>{metrics?.completion ?? '…'}</td>
                      <td>
                        <Button size="icon" variant="ghost" className="size-8" aria-label={`Xóa ${job.name}`} onClick={() => setJobs(jobs.filter((j) => j.id !== job.id))}>
                          <X />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Workbench>
  );
}

function JobForm({ full, onAdd, suggested }: { full?: string; onAdd: (job: Omit<Job, 'id'>) => void; suggested: string }) {
  return (
    // Four fields do not fit on one line of the sidebar.
    <div className="[&_form>div:first-of-type]:grid [&_form>div:first-of-type]:grid-cols-2">
    <OpForm
      title="Thêm việc"
      fields={[
        { name: 'name', label: 'Tên', placeholder: suggested, maxLength: JOB_LIMITS.name },
        { name: 'arrival', label: 'Đến lúc', placeholder: '0', numeric: true },
        { name: 'duration', label: 'Cần', placeholder: '3', numeric: true },
        { name: 'priority', label: 'Ưu tiên', placeholder: '1–5', numeric: true },
      ]}
      hint={`Đến lúc 0–${JOB_LIMITS.arrival}, cần 1–${JOB_LIMITS.duration} đơn vị, ưu tiên 1–5 (5 cao nhất).`}
      actions={[
        {
          label: 'Thêm',
          icon: <Plus />,
          run: ({ name, arrival, duration, priority }) => {
            if (full) return full;
            const parsed = [parseInteger(arrival || '0', { min: 0, max: JOB_LIMITS.arrival, name: 'Thời điểm đến' }), parseInteger(duration, { min: 1, max: JOB_LIMITS.duration, name: 'Thời gian cần' }), parseInteger(priority || '1', { min: 1, max: 5, name: 'Độ ưu tiên' })];
            const values: number[] = [];
            for (const p of parsed) {
              if (!p.ok) return p.error;
              values.push(p.value);
            }
            onAdd({ name: name.trim() || suggested, arrival: values[0], duration: values[1], priority: values[2] });
          },
        },
      ]}
    />
    </div>
  );
}

function Gantt({ jobs, slices, time, makespan, completed }: { jobs: Job[]; slices: Slice[]; time: number; makespan: number; completed: Set<number> }) {
  const tick = [1, 2, 5, 10, 20, 50].find((t) => makespan / t <= 16) ?? 100;
  const percent = (t: number) => `${(t / makespan) * 100}%`;
  return (
    <figure>
      <figcaption className="mb-2 text-sm font-medium">Biểu đồ Gantt</figcaption>
      <div className="grid grid-cols-[minmax(4.5rem,max-content)_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5">
        {jobs.map((job) => (
          <div key={job.id} className="contents">
            <span className="max-w-28 truncate text-xs font-medium">{job.name}</span>
            <div className="relative h-6 rounded bg-muted/60">
              <span aria-hidden title={`Đến lúc ${job.arrival}`} className="absolute inset-y-0 w-0.5 bg-muted-foreground/60" style={{ left: percent(job.arrival) }} />
              {slices
                .filter((s) => s.jobId === job.id && s.end > s.start)
                .map((s) => (
                  <span key={s.start} title={`${job.name}: ${s.start} đến ${s.end}`} className={cn('absolute inset-y-0.5 rounded-sm', FILL[completed.has(job.id) ? 'done' : s.end === time ? 'active' : 'default'])} style={{ left: percent(s.start), width: `calc(${percent(s.end - s.start)} - 1px)` }} />
                ))}
            </div>
          </div>
        ))}
        <span />
        <div aria-hidden className="relative h-4 font-mono text-[10px] text-muted-foreground">
          {Array.from({ length: Math.floor(makespan / tick) + 1 }, (_, i) => i * tick).map((t) => (
            <span key={t} className="absolute -translate-x-1/2" style={{ left: percent(t) }}>
              {t}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Vạch dọc đánh dấu thời điểm việc đến.</p>
    </figure>
  );
}

function Comparison({ jobs, quantum, current, onPick }: { jobs: Job[]; quantum: number; current: SchedulerId; onPick: (id: SchedulerId) => void }) {
  const rows = useMemo(() => SCHEDULER_IDS.map((id) => ({ id, ...schedule(id, jobs, quantum).summary })), [jobs, quantum]);
  const columns = [
    ['waiting', 'Chờ'],
    ['response', 'Phản hồi'],
    ['turnaround', 'Hoàn thành'],
    ['switches', 'Chuyển việc'],
  ] as const;
  const best = Object.fromEntries(columns.map(([key]) => [key, Math.min(...rows.map((r) => r[key]))]));
  return (
    <Panel title="So sánh trên cùng dữ liệu">
      {jobs.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có việc nào để so sánh.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm tabular-nums">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b [&>th]:pb-2 [&>th]:pr-3 [&>th]:font-medium">
                  <th>Thuật toán</th>
                  {columns.map(([key, label]) => (
                    <th key={key}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className={cn('border-b last:border-0 [&>td]:py-2 [&>td]:pr-3', row.id === current && 'font-medium')}>
                    <td>
                      <button type="button" onClick={() => onPick(row.id)} className="rounded-sm text-left text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                        {SCHEDULERS[row.id].name}
                      </button>
                    </td>
                    {columns.map(([key]) => (
                      <td key={key} className={cn(row[key] === best[key] && 'font-semibold text-success')}>
                        {key === 'switches' ? row[key] : decimal(row[key])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Giá trị trung bình trên {jobs.length} việc, Round Robin dùng quantum {quantum}. Màu xanh là tốt nhất trong cột.</p>
        </>
      )}
    </Panel>
  );
}
