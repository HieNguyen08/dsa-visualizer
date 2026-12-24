'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { OperationResult } from './operations';
import type { BaseStep } from './tones';
import { useStepPlayer } from './use-step-player';

const HISTORY_LIMIT = 50;

export interface HistoryEntry {
  id: number;
  kind: string;
  ok: boolean;
  summary: string;
}

/**
 * Holds a data structure and plays the steps of the latest operation. The state is committed at once, so
 * starting another operation while one is still playing is always safe.
 */
export function useOperationPlayer<State, Step extends BaseStep>(initial: State, describe: (state: State) => Step, sizeOf: (state: State) => number) {
  const [session, setSession] = useState(() => ({
    state: initial,
    steps: [describe(initial)] as Step[],
    history: [] as HistoryEntry[],
    counts: {} as Record<string, number>,
    total: 0,
    maxSize: sizeOf(initial),
    sizeSum: 0,
  }));
  const player = useStepPlayer(session.steps, { autoPlay: true });

  const run = useCallback(
    (operation: (state: State) => OperationResult<State, Step>) => {
      setSession((s) => {
        const { state, steps, kind, ok, summary } = operation(s.state);
        const total = s.total + 1;
        const size = sizeOf(state);
        return {
          state,
          steps,
          history: [{ id: total, kind, ok, summary }, ...s.history].slice(0, HISTORY_LIMIT),
          counts: ok ? { ...s.counts, [kind]: (s.counts[kind] ?? 0) + 1 } : s.counts,
          total,
          maxSize: Math.max(s.maxSize, size),
          sizeSum: s.sizeSum + size,
        };
      });
    },
    [sizeOf],
  );

  const stats = useMemo(
    () => ({ counts: session.counts, total: session.total, maxSize: session.maxSize, averageSize: session.total ? session.sizeSum / session.total : 0 }),
    [session],
  );

  return { state: session.state, player, run, history: session.history, stats };
}

/** Calls `action` shortly after the previous animation ends, for as long as `enabled`. */
export function useAutoDemo(enabled: boolean, isPlaying: boolean, action: () => void) {
  useEffect(() => {
    if (!enabled || isPlaying) return;
    const timer = setTimeout(action, 900);
    return () => clearTimeout(timer);
  });
}
