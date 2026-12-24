import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const html = readFileSync(fileURLToPath(new URL('../../public/sandbox/runner.html', import.meta.url)), 'utf8');
export const workerSource = /id="worker-source">([\s\S]*?)<\/script>/.exec(html)![1];

export interface WorkerMessage {
  type: 'start' | 'result' | 'fatal' | 'done';
  index?: number;
  value?: unknown;
  error?: string;
  logs?: { level: string; text: string }[];
}
interface Job {
  code: string;
  entry: string;
  kind?: string;
  inputs: unknown[][];
}

/** Runs the real worker script from runner.html, with only the Worker messaging replaced. */
export async function runWorker(job: Job, timeout = 5000): Promise<WorkerMessage[]> {
  const messages: WorkerMessage[] = [];
  const context = vm.createContext({ performance, console: {} });
  vm.runInContext('globalThis.self = globalThis', context);
  vm.runInContext(workerSource, context);
  // Cloning on both sides mirrors postMessage and brings values back to this realm.
  const port = { postMessage: (m: WorkerMessage) => messages.push(structuredClone(m)) };
  context.__event = { data: structuredClone(job), ports: [port] };
  await vm.runInContext('self.onmessage(__event)', context, { timeout });
  return messages;
}
