'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, errorMessage } from '@/lib/api-client';
import type { Page } from '@/lib/api-types';

interface State<T> {
  items: T[];
  nextCursor: string | null;
  loading: boolean;
  error: string | null;
}

/** Cursor-paginated list. Changing `url` starts over and discards responses still in flight. */
export function usePaged<T extends { id: string }>(url: string) {
  const [state, setState] = useState<State<T>>({ items: [], nextCursor: null, loading: true, error: null });
  const request = useRef<AbortController | null>(null);

  const load = useCallback(
    async (cursor: string | null) => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      setState((s) => ({ ...s, items: cursor ? s.items : [], loading: true, error: null }));
      try {
        const separator = url.includes('?') ? '&' : '?';
        const page = await apiFetch<Page<T>>(
          cursor ? `${url}${separator}cursor=${encodeURIComponent(cursor)}` : url,
          { signal: controller.signal },
        );
        setState((s) => {
          // An item created on this page can come back in a later one.
          const known = new Set(cursor ? s.items.map((i) => i.id) : []);
          const fresh = page.items.filter((i) => !known.has(i.id));
          return { items: cursor ? [...s.items, ...fresh] : fresh, nextCursor: page.nextCursor, loading: false, error: null };
        });
      } catch (error) {
        if (!controller.signal.aborted) setState((s) => ({ ...s, loading: false, error: errorMessage(error) }));
      }
    },
    [url],
  );

  useEffect(() => {
    void load(null);
    return () => request.current?.abort();
  }, [load]);

  const setItems = useCallback(
    (update: (items: T[]) => T[]) => setState((s) => ({ ...s, items: update(s.items) })),
    [],
  );

  return {
    ...state,
    setItems,
    loadMore: () => load(state.nextCursor),
    retry: () => load(state.items.length ? state.nextCursor : null),
  };
}
