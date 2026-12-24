'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Send, Square, Trash2, WifiOff } from 'lucide-react';
import { SignInPrompt } from '@/components/community/sign-in-prompt';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { RichText } from './rich-text';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

// Limits of chatSchema.
const MAX_MESSAGES = 20;
const MAX_LENGTH = 8_000;
const STARTERS = [
  'Giải thích Quick Sort và cách chọn chốt tốt',
  'Khi nào nên dùng BFS, khi nào nên dùng DFS?',
  'Vì sao bảng băm có độ phức tạp trung bình O(1)?',
  'Gợi ý cách nhận biết bài toán quy hoạch động',
];

const storageKey = (userId: string) => `dsa-chat:${userId}`;

function readHistory(userId: string): Message[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(storageKey(userId)) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (m): m is Message => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && !!m.content,
    );
  } catch {
    return [];
  }
}

export function AiAssistant() {
  const { data: session, status } = useSession();
  const userId = session?.user.id;
  if (status === 'loading') return <Skeleton className="h-96 rounded-lg" />;
  if (!userId) {
    return (
      <div className="space-y-6">
        <SignInPrompt>Đăng nhập để trò chuyện với trợ lý.</SignInPrompt>
        <div>
          <h2 className="mb-3 font-semibold">Bạn có thể hỏi</h2>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            {STARTERS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      </div>
    );
  }
  return <Chat key={userId} userId={userId} />;
}

function Chat({ userId }: { userId: string }) {
  // Only rendered once the session is known, so sessionStorage is available here.
  const [messages, setMessages] = useState<Message[]>(() => readHistory(userId));
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (streaming) return;
    try {
      sessionStorage.setItem(storageKey(userId), JSON.stringify(messages.slice(-40)));
    } catch {
      // Storage full or blocked: the chat still works, it just will not survive a reload.
    }
  }, [messages, streaming, userId]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || streaming) return;
    const history: Message[] = [...messages, { role: 'user', content }];
    const controller = new AbortController();
    request.current = controller;
    setMessages(history);
    setInput('');
    setError('');
    setStreaming(true);
    requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: 'nearest' }));

    let answer = '';
    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history.slice(-MAX_MESSAGES).map((m) => ({ ...m, content: m.content.slice(0, MAX_LENGTH) })),
        }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.message ?? 'Trợ lý chưa trả lời được, vui lòng thử lại.');
      }
      setOffline(response.headers.get('X-AI-Mode') === 'offline');
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += value;
        setMessages([...history, { role: 'assistant', content: answer }]);
      }
      if (!answer.trim()) throw new Error('Trợ lý không trả về nội dung nào, vui lòng thử lại.');
    } catch (e) {
      if (!controller.signal.aborted) {
        setError(
          e instanceof TypeError || !(e instanceof Error)
            ? 'Mất kết nối tới máy chủ. Kiểm tra mạng rồi thử lại.'
            : e.message,
        );
      }
      // Give the question back when nothing was answered, so it can be sent again.
      if (!answer.trim()) {
        setMessages(messages);
        setInput((current) => current || content);
      }
    } finally {
      setStreaming(false);
      inputRef.current?.focus();
    }
  }

  function clear() {
    setMessages([]);
    setOffline(false);
    setError('');
    inputRef.current?.focus();
  }

  const waiting = streaming && messages.at(-1)?.role === 'user';

  return (
    <div className="space-y-4">
      {offline && (
        <div role="status" className="flex gap-3 rounded-lg border border-warning/50 bg-warning/10 p-4 text-sm">
          <WifiOff className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          <p>
            <strong>Chế độ ngoại tuyến.</strong> Máy chủ chưa cấu hình mô hình AI, nên câu trả lời chỉ được tra từ danh mục
            bài học của trang.
          </p>
        </div>
      )}

      {messages.length === 0 ? (
        <div className="rounded-lg border bg-card p-6">
          <h2 className="mb-4 font-semibold">Bắt đầu với một câu hỏi</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {STARTERS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                className="rounded-md border p-3 text-left text-sm transition-colors hover:bg-accent"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ol className="space-y-6" aria-label="Cuộc trò chuyện">
          {messages.map((m, i) => (
            <li key={i} className={m.role === 'user' ? 'ml-auto w-fit max-w-[85%] rounded-lg bg-secondary px-4 py-3' : ''}>
              <span className="sr-only">{m.role === 'user' ? 'Bạn:' : 'Trợ lý:'}</span>
              <RichText text={m.content} markdown={m.role === 'assistant'} />
            </li>
          ))}
        </ol>
      )}
      {waiting && <p className="animate-pulse text-muted-foreground">Đang suy nghĩ...</p>}
      <p className="sr-only" role="status">
        {streaming ? 'Trợ lý đang trả lời' : messages.at(-1)?.role === 'assistant' ? 'Trợ lý đã trả lời xong' : ''}
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
        className="sticky bottom-0 space-y-2 bg-background pt-2 pb-4"
      >
        <div className="flex items-end gap-2 rounded-lg border border-input bg-card p-2 focus-within:ring-[3px] focus-within:ring-ring/50">
          <textarea
            ref={inputRef}
            aria-label="Câu hỏi của bạn"
            placeholder="Hỏi về một thuật toán"
            rows={2}
            maxLength={MAX_LENGTH}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              // Enter also confirms a composed Vietnamese word, which must not send.
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send(input);
              }
            }}
            className="field-sizing-content max-h-48 min-h-12 flex-1 resize-none bg-transparent px-2 py-1 outline-none"
          />
          {streaming ? (
            <Button type="button" variant="outline" onClick={() => request.current?.abort()}>
              <Square aria-hidden /> Dừng
            </Button>
          ) : (
            <Button type="submit" disabled={!input.trim()}>
              <Send aria-hidden /> Gửi
            </Button>
          )}
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Enter để gửi, Shift + Enter để xuống dòng</span>
          {messages.length > 0 && !streaming && (
            <Button type="button" variant="ghost" size="sm" onClick={clear}>
              <Trash2 aria-hidden /> Xóa cuộc trò chuyện
            </Button>
          )}
        </div>
      </form>
      <div ref={endRef} />
    </div>
  );
}
