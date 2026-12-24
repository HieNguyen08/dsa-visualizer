'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useSession } from 'next-auth/react';
import { toast } from '@/components/ui/toast';
import { apiFetch, errorMessage } from '@/lib/api-client';
import type { ProgressDto, ProgressItemDto } from '@/lib/api-types';

interface State {
  userId: string;
  data: ProgressDto | null;
  isLoading: boolean;
  error: string | null;
}

// One cache for the whole app, so every card and page sees the same bookmarks.
const INITIAL: State = { userId: '', data: null, isLoading: false, error: null };
let state = INITIAL;
const listeners = new Set<() => void>();
const pendingBookmarks = new Set<string>();
let latestLoad = 0;
let bookmarkEdits = 0;

function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

async function load(userId: string) {
  // Switching account must never show the previous account's data.
  const loadId = ++latestLoad;
  const editsBefore = bookmarkEdits;
  setState({ userId, data: state.userId === userId ? state.data : null, isLoading: true, error: null });
  try {
    const data = await apiFetch<ProgressDto>('/api/progress');
    if (loadId !== latestLoad || state.userId !== userId) return;
    // A bookmark toggled while this was in flight is newer than the response.
    const bookmarks = state.data && editsBefore !== bookmarkEdits ? state.data.bookmarks : data.bookmarks;
    setState({ data: { ...data, bookmarks }, isLoading: false });
  } catch (error) {
    if (loadId === latestLoad && state.userId === userId) setState({ isLoading: false, error: errorMessage(error) });
  }
}

function setBookmark(id: string, bookmarked: boolean) {
  if (!state.data) return;
  bookmarkEdits++;
  const others = state.data.bookmarks.filter((b) => b !== id);
  setState({ data: { ...state.data, bookmarks: bookmarked ? [...others, id] : others } });
}

function suggestSignIn(message: string) {
  const callbackUrl = encodeURIComponent(window.location.pathname + window.location.search);
  toast.info(message, { action: { label: 'Đăng nhập', href: `/auth/signin?callbackUrl=${callbackUrl}` } });
}

export function useProgress() {
  const { data: session, status } = useSession();
  const userId = session?.user.id ?? '';
  const snapshot = useSyncExternalStore(subscribe, () => state, () => INITIAL);
  const isCurrent = snapshot.userId === userId;

  useEffect(() => {
    if (userId && state.userId !== userId) void load(userId);
    if (!userId && status !== 'loading' && state.userId) setState(INITIAL);
  }, [userId, status]);

  const refresh = useCallback(async () => {
    if (userId) await load(userId);
  }, [userId]);

  const toggleBookmark = useCallback(
    async (id: string) => {
      if (!userId) return suggestSignIn('Đăng nhập để lưu bài học.');
      if (!state.data || pendingBookmarks.has(id)) return;
      const next = !state.data.bookmarks.includes(id);
      pendingBookmarks.add(id);
      setBookmark(id, next);
      try {
        await apiFetch<void>(`/api/bookmarks/${encodeURIComponent(id)}`, { method: next ? 'PUT' : 'DELETE' });
      } catch (error) {
        if (state.userId === userId) setBookmark(id, !next);
        toast.error(errorMessage(error));
      } finally {
        pendingBookmarks.delete(id);
      }
    },
    [userId],
  );

  /** Resolves to whether the lesson was saved as completed. */
  const markComplete = useCallback(
    async (id: string): Promise<boolean> => {
      if (!userId) {
        suggestSignIn('Đăng nhập để lưu tiến độ học.');
        return false;
      }
      try {
        const item = await apiFetch<ProgressItemDto>('/api/progress', {
          method: 'POST',
          body: JSON.stringify({ algorithmId: id, completed: true }),
        });
        if (state.data && state.userId === userId) {
          setState({ data: { ...state.data, items: [...state.data.items.filter((i) => i.algorithmId !== id), item] } });
        }
        // Streak and activity are computed by the server.
        void load(userId);
        toast.success('Đã đánh dấu hoàn thành.');
        return true;
      } catch (error) {
        toast.error(errorMessage(error));
        return false;
      }
    },
    [userId],
  );

  return {
    data: isCurrent ? snapshot.data : null,
    isLoading: status === 'loading' || (!!userId && (!isCurrent || (snapshot.isLoading && !snapshot.data))),
    error: isCurrent ? snapshot.error : null,
    isSignedIn: !!userId,
    refresh,
    toggleBookmark,
    markComplete,
  };
}
