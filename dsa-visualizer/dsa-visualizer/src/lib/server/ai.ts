import 'server-only';
import type { z } from 'zod';
import { ALGORITHMS, CATEGORIES, DIFFICULTIES, normalizeText, type Algorithm } from '@/lib/algorithms';
import type { chatSchema } from '@/lib/validations';

type Message = z.infer<typeof chatSchema>['messages'][number];

const MESSAGES_URL = 'https://api.anthropic.com/v1/messages';
const MAX_OUTPUT_TOKENS = 8_000;
const MAX_HISTORY_CHARS = 40_000;
const TIMEOUT_MS = 110_000;

const SYSTEM_PROMPT = `Bạn là trợ giảng môn Cấu trúc dữ liệu và Giải thuật của một trang web học bằng hình ảnh trực quan.

- Trả lời bằng tiếng Việt, rõ ràng và ngắn gọn; giữ nguyên thuật ngữ tiếng Anh quen dùng.
- Giải thích ý tưởng trước, sau đó mới tới các bước, ví dụ nhỏ và độ phức tạp thời gian, bộ nhớ.
- Khi người học nhờ giải bài tập, hãy gợi ý từng bước để họ tự làm trước khi đưa lời giải đầy đủ.
- Ví dụ mã dùng JavaScript, trừ khi người học yêu cầu ngôn ngữ khác.
- Nếu câu hỏi không liên quan tới lập trình hoặc thuật toán, hãy lịch sự đưa cuộc trò chuyện về môn học.
- Nếu không chắc chắn, hãy nói rõ. Chỉ giới thiệu các bài học có trong danh sách dưới đây và dùng đúng đường dẫn.

Các bài học trên trang:
${ALGORITHMS.map((a) => `- ${a.title}: ${a.href}`).join('\n')}`;

export interface AiConfig {
  apiKey: string;
  model: string;
}

/** Null unless both values are set, which selects the offline catalog answer. */
export function aiConfig(): AiConfig | null {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  const model = process.env.AI_MODEL?.trim();
  return apiKey && model ? { apiKey, model } : null;
}

/** Keeps the most recent turns that fit, starting with a user turn as the API requires. */
export function trimHistory(messages: Message[]): Message[] {
  let chars = 0;
  let start = messages.length;
  while (start > 0 && chars + messages[start - 1].content.length <= MAX_HISTORY_CHARS) {
    chars += messages[--start].content.length;
  }
  while (messages[start].role !== 'user') start++;
  return messages.slice(start);
}

interface StreamEvent {
  type: string;
  delta?: { type?: string; text?: string; stop_reason?: string | null };
  error?: { type?: string };
}

async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<StreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line.startsWith('data:')) yield JSON.parse(line.slice(5)) as StreamEvent;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

/** Yields the answer as plain text and throws when the upstream fails. */
export async function* streamAnswer(config: AiConfig, messages: Message[], signal: AbortSignal): AsyncGenerator<string> {
  const response = await fetch(MESSAGES_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: MAX_OUTPUT_TOKENS,
      system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      messages: trimHistory(messages),
      stream: true,
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });
  if (!response.ok || !response.body) {
    await response.body?.cancel().catch(() => undefined);
    throw new Error(`AI upstream responded with ${response.status}`);
  }

  let hasText = false;
  let stopReason: string | null = null;
  for await (const event of readEvents(response.body)) {
    if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta' && event.delta.text) {
      hasText = true;
      yield event.delta.text;
    } else if (event.type === 'message_delta') {
      stopReason = event.delta?.stop_reason ?? stopReason;
    } else if (event.type === 'error') {
      throw new Error(`AI upstream stream error: ${event.error?.type}`);
    }
  }

  if (!stopReason) throw new Error('AI upstream closed the stream early');
  if (stopReason === 'refusal') {
    yield hasText
      ? '\n\n_Trợ giảng đã dừng câu trả lời này; phần ở trên có thể chưa đầy đủ._'
      : 'Mình không thể trả lời câu hỏi này. Bạn hãy thử diễn đạt lại hoặc hỏi về một thuật toán cụ thể nhé.';
  } else if (stopReason === 'max_tokens') {
    yield hasText
      ? '\n\n_Câu trả lời đã đạt giới hạn độ dài. Hãy nhắn "tiếp tục" để xem phần còn lại._'
      : 'Câu hỏi này quá rộng để trả lời trong một lần. Bạn hãy chia nhỏ câu hỏi nhé.';
  } else if (!hasText) {
    throw new Error('AI upstream returned no text');
  }
}

// Question words and fillers, written without diacritics.
const STOP_WORDS = new Set(
  (
    'la gi the nao nhu cach hoat dong giai thich cho toi minh ban hay ve cua va voi mot cac nhung co khong khi ' +
    'thi duoc de trong tren tai sao vi du do phuc tap thoi gian thuat toan hoc bai hoi giup what is how does the an of explain'
  ).split(' '),
);
const words = (text: string) => normalizeText(text).match(/[\p{L}\p{N}*]+/gu) ?? [];

export function rankLessons(question: string): Algorithm[] {
  const terms = new Set(words(question).filter((w) => w.length > 1 && !STOP_WORDS.has(w)));
  return ALGORITHMS.map((algorithm) => {
    const title = new Set(words(`${algorithm.title} ${algorithm.id}`));
    const concepts = new Set(words(algorithm.concepts.join(' ')));
    const description = new Set(words(algorithm.description));
    let score = 0;
    for (const term of terms) {
      score += title.has(term) ? 3 : concepts.has(term) ? 2 : description.has(term) ? 1 : 0;
    }
    // Among equal matches the shorter title is the closer one: "stack" means Stack first.
    return { algorithm, score: score && score + 1 / title.size };
  })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((r) => r.algorithm);
}

/** Deterministic answer from the lesson catalog for when no AI is configured. */
export function offlineAnswer(question: string): string {
  const notice =
    'Trợ lý AI chưa được cấu hình, nên đây là thông tin tra cứu từ danh mục bài học, không phải câu trả lời do AI tạo.';
  const lessons = rankLessons(question);
  if (lessons.length === 0) {
    return `${notice}\n\nMình chưa tìm thấy bài học phù hợp. Hãy thử nhập tên một thuật toán hoặc cấu trúc dữ liệu, ví dụ "Stack", "Dijkstra" hay "quy hoạch động", hoặc xem toàn bộ bài học tại [danh mục](/visualizer).`;
  }
  const sections = lessons.map(
    (a) => `**${a.title}** (${CATEGORIES[a.category]}, ${DIFFICULTIES[a.difficulty]})
${a.description}
- Độ phức tạp điển hình: ${a.complexity}
- Khái niệm chính: ${a.concepts.join(', ')}
- [Mở bài học](${a.href}), khoảng ${a.minutes} phút`,
  );
  return `${notice}\n\n${sections.join('\n\n')}`;
}
