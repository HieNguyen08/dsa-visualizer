'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Sideways scroller that follows the child marked with `data-focus`. */
export function KeepInView({ label, watch, children }: { label: string; watch: unknown; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = box.current?.querySelector('[data-focus]');
    if (!box.current || !target) return;
    const outer = box.current.getBoundingClientRect();
    const inner = target.getBoundingClientRect();
    if (inner.left < outer.left + 24 || inner.right > outer.right - 24) box.current.scrollLeft += inner.left - outer.left - outer.width / 3;
  }, [watch]);
  return (
    <div ref={box} tabIndex={0} role="group" aria-label={label} className="overflow-x-auto rounded-md pb-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {children}
    </div>
  );
}
