'use client';

import { useCallback, useEffect, useState } from 'react';

export const PLAYER_SPEEDS = [0.25, 0.5, 1, 2, 4, 8, 16] as const;
const BASE_DELAY_MS = 900;

export interface StepPlayer<T = unknown> {
  index: number;
  /** Current step. Only undefined at runtime when `steps` is empty, so generators should always emit one step. */
  step: T;
  total: number;
  isPlaying: boolean;
  /** Multiplier; 1 is roughly one step per second. */
  speed: number;
  setSpeed: (speed: number) => void;
  /** Starts over when called on the last step. */
  play: () => void;
  pause: () => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (index: number) => void;
  reset: () => void;
  isFirst: boolean;
  isLast: boolean;
}

interface Options {
  initialSpeed?: number;
  /** Start playing whenever `steps` is replaced (not on mount). Suits "press a button, watch the operation". */
  autoPlay?: boolean;
}

/** `steps` must keep its identity between renders (useMemo/useState): a new array rewinds the player. */
export function useStepPlayer<T>(steps: readonly T[], { initialSpeed = 1, autoPlay = false }: Options = {}): StepPlayer<T> {
  const [speed, setSpeed] = useState(initialSpeed);
  const [stored, setState] = useState({ steps, index: 0, isPlaying: false });
  const last = Math.max(0, steps.length - 1);

  let state = stored;
  if (stored.steps !== steps) {
    state = { steps, index: 0, isPlaying: autoPlay && last > 0 };
    setState(state);
  }
  const { index, isPlaying } = state;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(
      () => setState((s) => ({ ...s, index: Math.min(s.index + 1, last), isPlaying: s.index + 1 < last })),
      BASE_DELAY_MS / speed,
    );
    return () => clearTimeout(timer);
  }, [isPlaying, index, last, speed, steps]);

  const seek = useCallback(
    (to: number) => setState((s) => ({ ...s, index: Math.max(0, Math.min(Math.round(to), last)), isPlaying: false })),
    [last],
  );
  const play = useCallback(
    () => setState((s) => ({ ...s, index: s.index >= last ? 0 : s.index, isPlaying: last > 0 })),
    [last],
  );
  const pause = useCallback(() => setState((s) => ({ ...s, isPlaying: false })), []);

  return {
    index,
    step: steps[index],
    total: steps.length,
    isPlaying,
    speed,
    setSpeed,
    play,
    pause,
    toggle: isPlaying ? pause : play,
    next: () => seek(index + 1),
    prev: () => seek(index - 1),
    seek,
    reset: () => seek(0),
    isFirst: index === 0,
    isLast: index >= last,
  };
}
