import { annotate } from './code';
import type { BaseStep } from './tones';

export interface Job {
  id: number;
  name: string;
  arrival: number;
  duration: number;
  /** 1 (low) to 5 (high). */
  priority: number;
}
export type SchedulerId = 'fifo' | 'priority' | 'sjf' | 'rr';
export const SCHEDULERS: Record<SchedulerId, { name: string; note: string; pros: string; cons: string }> = {
  fifo: { name: 'FIFO', note: 'Xử lý theo thứ tự đến.', pros: 'Đơn giản, công bằng, không bỏ đói.', cons: 'Việc ngắn phải chờ sau việc dài.' },
  priority: { name: 'Ưu tiên', note: 'Chọn việc có độ ưu tiên cao nhất, không ngắt việc đang chạy.', pros: 'Việc quan trọng được xử lý sớm.', cons: 'Việc ưu tiên thấp có thể bị bỏ đói.' },
  sjf: { name: 'Ngắn nhất trước (SJF)', note: 'Chọn việc có thời gian xử lý ngắn nhất trong hàng đợi, không ngắt.', pros: 'Thời gian chờ trung bình nhỏ nhất khi mọi việc đến cùng lúc.', cons: 'Phải biết trước thời gian xử lý; việc dài có thể bị bỏ đói.' },
  rr: { name: 'Round Robin', note: 'Mỗi việc chạy tối đa một lượt (quantum) rồi quay lại cuối hàng.', pros: 'Phản hồi nhanh và công bằng.', cons: 'Tốn chi phí chuyển đổi, thời gian hoàn thành có thể dài.' },
};
export const SCHEDULER_IDS = Object.keys(SCHEDULERS) as SchedulerId[];
export const JOB_LIMITS = { count: 10, arrival: 50, duration: 20, name: 20, quantum: 10 };

export interface Slice {
  jobId: number;
  start: number;
  end: number;
}
export interface JobMetrics {
  /** First time the job ran, minus its arrival. */
  response: number;
  /** Time spent in the queue. */
  waiting: number;
  /** Completion minus arrival. */
  turnaround: number;
  completion: number;
}
export interface ScheduleStep extends BaseStep {
  time: number;
  running: number | null;
  /** Waiting job ids, next one first. */
  queue: number[];
  remaining: Record<number, number>;
  completed: number[];
  /** Timeline up to `time`. */
  slices: Slice[];
}
export interface Schedule {
  steps: ScheduleStep[];
  slices: Slice[];
  metrics: Record<number, JobMetrics>;
  summary: { waiting: number; response: number; turnaround: number; throughput: number; makespan: number; switches: number };
}

const ORDER: Record<SchedulerId, (a: Job, b: Job) => number> = {
  fifo: () => 0,
  rr: () => 0,
  priority: (a, b) => b.priority - a.priority,
  sjf: (a, b) => a.duration - b.duration,
};

/** Simulates a single server in whole time units. Ties are broken by arrival, then by input order. */
export function schedule(id: SchedulerId, jobs: readonly Job[], quantum = 2): Schedule {
  const pending = [...jobs].sort((a, b) => a.arrival - b.arrival);
  const queue: Job[] = [];
  const remaining: Record<number, number> = Object.fromEntries(jobs.map((j) => [j.id, j.duration]));
  const metrics: Record<number, JobMetrics> = {};
  const firstRun: Record<number, number> = {};
  const slices: Slice[] = [];
  const completed: number[] = [];
  const steps: ScheduleStep[] = [];
  let time = 0;
  const emit = (at: string, text: string, running: number | null = null) =>
    steps.push({ at, text, time, running, queue: queue.map((j) => j.id), remaining: { ...remaining }, completed: [...completed], slices: slices.map((s) => ({ ...s })) });

  /** Moves jobs that have arrived into the queue; Array.sort is stable, so ties stay in arrival order. */
  const admit = () => {
    const arrived: Job[] = [];
    while (pending.length && pending[0].arrival <= time) arrived.push(pending.shift()!);
    queue.push(...arrived);
    queue.sort(ORDER[id]);
    return arrived.length ? ` ${arrived.map((j) => j.name).join(', ')} vào hàng đợi.` : '';
  };

  const news = admit();
  emit('admit', jobs.length ? `Thời điểm 0, máy chủ rảnh.${news}` : 'Chưa có việc nào. Hãy thêm việc để bắt đầu.');
  while (queue.length || pending.length) {
    if (!queue.length) {
      const until = pending[0].arrival;
      const text = `Hàng đợi rỗng, máy chủ nghỉ từ ${time} đến ${until}.`;
      time = until;
      const arrived = admit();
      emit('idle', text + arrived);
      continue;
    }
    const job = queue.shift()!;
    const slice: Slice = { jobId: job.id, start: time, end: time };
    slices.push(slice);
    firstRun[job.id] ??= time;
    const limit = id === 'rr' ? Math.min(quantum, remaining[job.id]) : remaining[job.id];
    emit('dispatch', `Thời điểm ${time}: chọn ${job.name}, ${id === 'rr' ? `chạy tối đa ${limit} đơn vị trong lượt này` : `cần ${remaining[job.id]} đơn vị`}.`, job.id);
    for (let k = 0; k < limit; k++) {
      time++;
      slice.end = time;
      remaining[job.id]--;
      const arrived = admit();
      emit('run', `Thời điểm ${time}: ${job.name} chạy 1 đơn vị, còn ${remaining[job.id]}.${arrived}`, job.id);
    }
    if (remaining[job.id] === 0) {
      completed.push(job.id);
      const turnaround = time - job.arrival;
      metrics[job.id] = { completion: time, turnaround, waiting: turnaround - job.duration, response: firstRun[job.id] - job.arrival };
      emit('finish', `${job.name} hoàn thành tại thời điểm ${time}, đã chờ tổng cộng ${turnaround - job.duration} đơn vị.`);
    } else {
      queue.push(job);
      emit('requeue', `Hết quantum: ${job.name} còn ${remaining[job.id]} đơn vị, quay lại cuối hàng đợi.`);
    }
  }
  const all = Object.values(metrics);
  const average = (pick: (m: JobMetrics) => number) => (all.length ? all.reduce((sum, m) => sum + pick(m), 0) / all.length : 0);
  if (jobs.length) emit('done', `Hoàn tất ${jobs.length} việc trong ${time} đơn vị thời gian.`);
  return {
    steps,
    slices,
    metrics,
    summary: {
      waiting: average((m) => m.waiting),
      response: average((m) => m.response),
      turnaround: average((m) => m.turnaround),
      throughput: time ? all.length / time : 0,
      makespan: time,
      switches: slices.filter((s, i) => i > 0 && slices[i - 1].jobId !== s.jobId).length,
    },
  };
}

const nonPreemptive = (pick: string, pythonPick: string) =>
  annotate({
    javascript: `
function schedule(jobs) {
  const pending = [...jobs].sort((a, b) => a.arrival - b.arrival);
  const queue = [], done = [];
  let time = 0;
  while (pending.length > 0 || queue.length > 0) {
    while (pending.length > 0 && pending[0].arrival <= time) {
      queue.push(pending.shift()); @@admit
    }
    if (queue.length === 0) {
      time = pending[0].arrival; @@idle
      continue;
    }
    ${pick}
    const job = queue.shift(); @@dispatch
    time += job.duration; @@run
    done.push({ ...job, waiting: time - job.arrival - job.duration }); @@finish
  }
  return done; @@done
}`,
    python: `
def schedule(jobs):
    pending = deque(sorted(jobs, key=lambda j: j.arrival))
    queue, done, time = [], [], 0
    while pending or queue:
        while pending and pending[0].arrival <= time:
            queue.append(pending.popleft()) @@admit
        if not queue:
            time = pending[0].arrival @@idle
            continue
        ${pythonPick}
        job = queue.pop(0) @@dispatch
        time += job.duration @@run
        done.append((job, time - job.arrival - job.duration)) @@finish
    return done @@done`,
  });

export const SCHEDULER_CODE: Record<SchedulerId, ReturnType<typeof annotate>> = {
  fifo: nonPreemptive('// FIFO: giữ nguyên thứ tự đến', '# FIFO: giữ nguyên thứ tự đến'),
  priority: nonPreemptive('queue.sort((a, b) => b.priority - a.priority);', 'queue.sort(key=lambda j: -j.priority)'),
  sjf: nonPreemptive('queue.sort((a, b) => a.duration - b.duration);', 'queue.sort(key=lambda j: j.duration)'),
  rr: annotate({
    javascript: `
function roundRobin(jobs, quantum) {
  const pending = [...jobs].sort((a, b) => a.arrival - b.arrival);
  const queue = [], left = new Map(jobs.map((j) => [j, j.duration]));
  let time = 0;
  const admit = () => {
    while (pending.length > 0 && pending[0].arrival <= time) queue.push(pending.shift()); @@admit
  };
  admit();
  while (pending.length > 0 || queue.length > 0) {
    if (queue.length === 0) {
      time = pending[0].arrival; @@idle
      admit();
      continue;
    }
    const job = queue.shift(); @@dispatch
    const slice = Math.min(quantum, left.get(job));
    time += slice; @@run
    left.set(job, left.get(job) - slice);
    admit();  // việc mới đến đứng trước việc vừa hết lượt
    if (left.get(job) > 0) queue.push(job); @@requeue
    else job.finishedAt = time; @@finish
  }
  return jobs; @@done
}`,
    python: `
def round_robin(jobs, quantum):
    pending = deque(sorted(jobs, key=lambda j: j.arrival))
    queue, left, time = deque(), {j: j.duration for j in jobs}, 0

    def admit():
        while pending and pending[0].arrival <= time:
            queue.append(pending.popleft()) @@admit

    admit()
    while pending or queue:
        if not queue:
            time = pending[0].arrival @@idle
            admit()
            continue
        job = queue.popleft() @@dispatch
        run = min(quantum, left[job])
        time += run @@run
        left[job] -= run
        admit()  # việc mới đến đứng trước việc vừa hết lượt
        if left[job]:
            queue.append(job) @@requeue
        else:
            job.finished_at = time @@finish
    return jobs @@done`,
  }),
};
