'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ALGORITHMS } from '@/lib/algorithms';
import { cn } from '@/lib/utils';
import { LESSON_GROUPS, PAGES } from './nav-items';

export function MobileNav({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current = (href: string) => (pathname === href ? 'page' : undefined);
  const close = () => setOpen(false);
  const linkClass =
    'flex min-h-11 items-center rounded-md px-3 text-base hover:bg-accent aria-[current=page]:bg-accent aria-[current=page]:font-semibold';

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Mở menu" className={className}>
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[88vw] gap-0 sm:max-w-sm">
        <SheetHeader className="border-b">
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">Các trang và bài học</SheetDescription>
        </SheetHeader>
        <nav aria-label="Menu di động" className="flex-1 overflow-y-auto overscroll-contain p-3">
          {PAGES.map((p) => (
            <Link key={p.href} href={p.href} aria-current={current(p.href)} onClick={close} className={linkClass}>
              {p.label}
            </Link>
          ))}
          <Link
            href="/visualizer"
            aria-current={current('/visualizer')}
            onClick={close}
            className={cn(linkClass, 'mt-3 justify-between border-t pt-1')}
          >
            Tất cả bài học
            <span className="font-mono text-sm text-muted-foreground">{ALGORITHMS.length}</span>
          </Link>
          {LESSON_GROUPS.map((group) => (
            <details key={group.id} open={group.items.some((a) => a.href === pathname)} className="group">
              <summary className={cn(linkClass, 'cursor-pointer list-none justify-between [&::-webkit-details-marker]:hidden')}>
                {group.label}
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="mb-2 ml-3 border-l pl-2">
                {group.items.map((a) => (
                  <Link
                    key={a.id}
                    href={a.href}
                    aria-current={current(a.href)}
                    onClick={close}
                    className={cn(linkClass, 'text-sm')}
                  >
                    {a.title}
                  </Link>
                ))}
              </div>
            </details>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
