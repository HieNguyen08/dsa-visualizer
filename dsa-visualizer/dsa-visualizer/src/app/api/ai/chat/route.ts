import { aiConfig, offlineAnswer, streamAnswer } from '@/lib/server/ai';
import { ApiError, enforceRateLimit, parseBody, requireUser, route } from '@/lib/server/api';
import { chatSchema } from '@/lib/validations';

export const maxDuration = 120;

// Room for the longest history chatSchema allows; older turns are trimmed before sending.
const MAX_CHAT_BYTES = 600_000;

const headers = (mode: 'live' | 'offline') => ({
  'Content-Type': 'text/plain; charset=utf-8',
  'X-AI-Mode': mode,
  'X-Accel-Buffering': 'no',
});

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  await enforceRateLimit(`ai:${user.id}`, 20, 60 * 60);
  const { messages } = await parseBody(request, chatSchema, MAX_CHAT_BYTES);

  const config = aiConfig();
  if (!config) {
    return new Response(offlineAnswer(messages[messages.length - 1].content), { headers: headers('offline') });
  }

  const abort = new AbortController();
  const answer = streamAnswer(config, messages, AbortSignal.any([request.signal, abort.signal]));
  // Waiting for the first text means early failures can still be reported as a 502.
  const first = await answer.next().catch((error: unknown) => {
    if (!request.signal.aborted) console.error('AI request failed', error);
    throw new ApiError(502, 'Trợ lý AI đang gặp sự cố, vui lòng thử lại sau');
  });

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      if (!first.done) controller.enqueue(encoder.encode(first.value));
    },
    async pull(controller) {
      try {
        const { done, value } = await answer.next();
        if (done) controller.close();
        else controller.enqueue(encoder.encode(value));
      } catch (error) {
        if (abort.signal.aborted || request.signal.aborted) return;
        console.error('AI stream interrupted', error);
        controller.enqueue(encoder.encode('\n\n_Kết nối tới trợ lý AI bị gián đoạn, câu trả lời có thể chưa đầy đủ._'));
        controller.close();
      }
    },
    cancel() {
      abort.abort();
    },
  });
  return new Response(body, { headers: headers('live') });
});
