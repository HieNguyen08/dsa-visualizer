'use client';

import { useEffect, useRef } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PLAYER_SPEEDS, type StepPlayer } from '@/lib/viz/use-step-player';

interface PlayerControlsProps {
  player: StepPlayer;
  /** Turn off on all but one player when a page shows several. */
  shortcuts?: boolean;
  className?: string;
}

const INTERACTIVE = 'input, textarea, select, button, a, [contenteditable="true"], [role="slider"], [role="tab"], [role="combobox"], [role="dialog"], [role="listbox"], [role="menu"]';

export function PlayerControls({ player, shortcuts = true, className }: PlayerControlsProps) {
  const latest = useRef(player);
  useEffect(() => {
    latest.current = player;
  });

  useEffect(() => {
    if (!shortcuts) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest(INTERACTIVE)) return;
      const p = latest.current;
      if (p.total < 2) return;
      const action = { ' ': p.toggle, ArrowRight: p.next, ArrowLeft: p.prev }[event.key];
      if (!action || (event.key === ' ' && event.repeat)) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcuts]);

  const single = player.total < 2;
  const atEnd = player.isLast && !single;
  const playLabel = player.isPlaying ? 'Tạm dừng' : atEnd ? 'Phát lại từ đầu' : 'Phát';

  return (
    <div
      role="group"
      aria-label="Điều khiển mô phỏng"
      className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border bg-card px-3 py-2.5 text-card-foreground shadow-sm', className)}
    >
      <div className="flex items-center gap-1">
        <StepButton label="Về đầu" inactive={player.isFirst} onClick={player.reset}>
          <RotateCcw />
        </StepButton>
        <StepButton label="Lùi một bước" inactive={player.isFirst} onClick={player.prev}>
          <SkipBack />
        </StepButton>
        <Button size="icon" className="rounded-full" aria-label={playLabel} title={`${playLabel} (Space)`} disabled={single} onClick={player.toggle}>
          {player.isPlaying ? <Pause /> : <Play className="translate-x-px" />}
        </Button>
        <StepButton label="Tiến một bước" inactive={player.isLast} onClick={player.next}>
          <SkipForward />
        </StepButton>
      </div>

      <input
        type="range"
        min={0}
        max={Math.max(1, player.total - 1)}
        value={player.index}
        disabled={single}
        onChange={(event) => player.seek(Number(event.target.value))}
        aria-label="Vị trí trong mô phỏng"
        aria-valuetext={`Bước ${player.index + 1} trên ${player.total}`}
        className="order-last h-6 min-w-0 basis-full cursor-pointer accent-primary disabled:cursor-default disabled:opacity-50 sm:order-none sm:flex-1 sm:basis-0"
      />

      <span className="ml-auto whitespace-nowrap font-mono text-xs tabular-nums text-muted-foreground sm:ml-0">
        {player.total === 0 ? 0 : player.index + 1} / {player.total}
      </span>
      <select
        aria-label="Tốc độ phát"
        value={player.speed}
        onChange={(event) => player.setSpeed(Number(event.target.value))}
        className="h-8 rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {PLAYER_SPEEDS.map((speed) => (
          <option key={speed} value={speed}>
            {speed}x
          </option>
        ))}
      </select>
    </div>
  );
}

// aria-disabled rather than disabled: a disabled button would drop keyboard focus at the first/last step.
function StepButton({ label, inactive, onClick, children }: { label: string; inactive: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      aria-disabled={inactive}
      onClick={() => !inactive && onClick()}
      className={cn(inactive && 'cursor-default opacity-40 hover:bg-transparent')}
    >
      {children}
    </Button>
  );
}
