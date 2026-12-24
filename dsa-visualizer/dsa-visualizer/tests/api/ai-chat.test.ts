import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST as chat } from '@/app/api/ai/chat/route';
import { rankLessons, trimHistory } from '@/lib/server/ai';
import { createUser, describeDb } from '../helpers/db';
import { request } from '../helpers/http';
import { signInAs } from '../helpers/session';

vi.mock('next-auth', async () => ({ getServerSession: (await import('../helpers/session')).getServerSession }));

const ask = (content: string) => chat(request('POST', '/', { messages: [{ role: 'user', content }] }));
const text = (value: string) => ({ type: 'content_block_delta', delta: { type: 'text_delta', text: value } });
const stop = (reason: string) => ({ type: 'message_delta', delta: { stop_reason: reason } });

/** Sends the events in 7-byte chunks, which splits lines and multi-byte characters. */
function upstream(events: object[]) {
  const bytes = new TextEncoder().encode(events.map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(''));
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < bytes.length; i += 7) controller.enqueue(bytes.slice(i, i + 7));
      controller.close();
    },
  });
  return new Response(stream);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('offline answers', () => {
  it.each([
    ['Ngăn xếp hoạt động như thế nào?', 'stack'],
    ['giai thich thuat toan Dijkstra', 'graph-algorithms'],
    ['Cây AVL là gì?', 'avl-tree'],
    ['quy hoach dong', 'dynamic-programming'],
  ])('%s', (question, id) => expect(rankLessons(question)[0]?.id).toBe(id));

  it('finds nothing for unrelated questions', () => expect(rankLessons('Thời tiết hôm nay?')).toEqual([]));
});

it('trims old turns and starts with the user', () => {
  const turn = (role: 'user' | 'assistant', content = 'x'.repeat(8000)) => ({ role, content });
  const history = [turn('user'), turn('assistant'), turn('user'), turn('assistant'), turn('user'), turn('assistant'), turn('user')];
  const trimmed = trimHistory(history);
  expect(trimmed).toHaveLength(5);
  expect(trimmed[0].role).toBe('user');
});

describeDb('AI chat API', () => {
  it('requires sign-in and is limited per user', async () => {
    signInAs(null);
    expect((await ask('Stack')).status).toBe(401);
    signInAs(await createUser());
    for (let i = 0; i < 20; i++) expect((await ask('Stack')).status).toBe(200);
    expect((await ask('Stack')).status).toBe(429);
  });

  it('says so when AI is not configured', async () => {
    signInAs(await createUser());
    vi.stubEnv('ANTHROPIC_API_KEY', 'key');
    const response = await ask('Stack là gì?');
    expect(response.headers.get('x-ai-mode')).toBe('offline');
    const answer = await response.text();
    expect(answer).toContain('chưa được cấu hình');
    expect(answer).toContain('/visualizer/stack');
  });

  async function live(result: () => Promise<Response>) {
    signInAs(await createUser());
    vi.stubEnv('ANTHROPIC_API_KEY', 'secret-key');
    vi.stubEnv('AI_MODEL', 'test-model');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fetchMock = vi.fn<typeof fetch>(result);
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  }

  it('streams plain text', async () => {
    const fetchMock = await live(async () => upstream([text('Ngăn xếp '), text('là LIFO'), stop('end_turn')]));
    const response = await ask('Stack?');
    expect(response.headers.get('x-ai-mode')).toBe('live');
    expect(await response.text()).toBe('Ngăn xếp là LIFO');
    expect(JSON.parse(fetchMock.mock.calls[0][1]!.body as string)).toMatchObject({ model: 'test-model', stream: true });
  });

  it.each([
    ['HTTP error', async () => new Response('secret detail', { status: 401 })],
    ['network error', async () => Promise.reject(new Error('secret detail'))],
    ['error event', async () => upstream([{ type: 'error', error: { type: 'overloaded_error', message: 'secret detail' } }])],
    ['empty stream', async () => upstream([])],
  ])('hides upstream failures: %s', async (_name, result) => {
    await live(result);
    const response = await ask('Stack?');
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain('secret');
  });

  it('explains refusals and interruptions', async () => {
    await live(async () => upstream([stop('refusal')]));
    expect(await (await ask('?')).text()).toContain('không thể trả lời');
    await live(async () => upstream([text('Một phần'), stop('refusal')]));
    expect(await (await ask('?')).text()).toMatch(/^Một phần[\s\S]+đã dừng/);
    await live(async () => upstream([text('Một phần')]));
    expect(await (await ask('?')).text()).toMatch(/^Một phần[\s\S]+gián đoạn/);
  });

  it('aborts the upstream request when the reader leaves', async () => {
    const fetchMock = await live(async () => {
      const first = new TextEncoder().encode(`data: ${JSON.stringify(text('a'))}\n\n`);
      return new Response(new ReadableStream({ start: (c) => c.enqueue(first) }));
    });
    const response = await ask('?');
    const reader = response.body!.getReader();
    await reader.read();
    await reader.cancel();
    expect(fetchMock.mock.calls[0][1]!.signal!.aborted).toBe(true);
  });
});
