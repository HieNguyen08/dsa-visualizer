'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as NavigationMenu from '@radix-ui/react-navigation-menu';
import { ChevronDown, Search } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { ALGORITHMS } from '@/lib/algorithms';
import { cn } from '@/lib/utils';
import { CommandPalette } from './command-palette';
import { LogoMark } from './logo';
import { MobileNav } from './mobile-nav';
import { isLessonPath, LESSON_GROUPS, PAGES } from './nav-items';
import { UserMenu } from './user-menu';

const topLink =
  'flex h-14 items-center gap-1 border-b-2 border-transparent px-2 text-sm whitespace-nowrap xl:px-2.5 font-medium text-muted-foreground hover:text-foreground data-[state=open]:text-foreground';
const topLinkActive = 'border-primary text-foreground';

export function Navbar() {
  const pathname = usePathname();
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="container flex h-14 items-center gap-2">
        <Link href="/" className="mr-3 flex shrink-0 items-center gap-2.5 font-semibold">
          <LogoMark />
          <span className="sr-only sm:not-sr-only">DSA Visualizer</span>
        </Link>

        <NavigationMenu.Root className="hidden lg:block" aria-label="Chính" delayDuration={120}>
          <NavigationMenu.List className="flex">
            <NavigationMenu.Item>
              <NavigationMenu.Trigger className={cn(topLink, 'group', isLessonPath(pathname) && topLinkActive)}>
                Bài học
                <ChevronDown className="size-3.5 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
              </NavigationMenu.Trigger>
              <NavigationMenu.Content className="container py-6">
                <div className="columns-4 gap-8">
                  {LESSON_GROUPS.map((group) => (
                    <section key={group.id} className="mb-6 break-inside-avoid">
                      <h2 className="mb-1.5 text-sm font-semibold">{group.label}</h2>
                      <ul>
                        {group.items.map((a) => (
                          <li key={a.id}>
                            <NavigationMenu.Link asChild active={a.href === pathname}>
                              <Link
                                href={a.href}
                                className="-mx-2 block rounded px-2 py-1 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground aria-[current=page]:font-semibold aria-[current=page]:text-primary"
                              >
                                {a.title}
                              </Link>
                            </NavigationMenu.Link>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
                <NavigationMenu.Link asChild active={pathname === '/visualizer'}>
                  <Link href="/visualizer" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                    Xem và lọc cả {ALGORITHMS.length} bài
                  </Link>
                </NavigationMenu.Link>
              </NavigationMenu.Content>
            </NavigationMenu.Item>
            {PAGES.map((p) => (
              <NavigationMenu.Item key={p.href}>
                <NavigationMenu.Link asChild active={pathname === p.href}>
                  <Link href={p.href} className={cn(topLink, pathname === p.href && topLinkActive)}>
                    {p.label}
                  </Link>
                </NavigationMenu.Link>
              </NavigationMenu.Item>
            ))}
          </NavigationMenu.List>
          <NavigationMenu.Viewport className="absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b bg-popover text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        </NavigationMenu.Root>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Tìm bài học"
            aria-keyshortcuts="Control+K Meta+K"
            className="flex size-9 items-center justify-center gap-2 rounded-md text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground sm:w-auto sm:border sm:border-input sm:px-2.5 lg:max-xl:w-9 lg:max-xl:px-0"
          >
            <Search className="size-4" aria-hidden />
            <span className="hidden whitespace-nowrap sm:inline lg:max-xl:hidden">Tìm bài</span>
            <kbd className="hidden rounded bg-muted px-1.5 font-mono text-xs whitespace-nowrap sm:inline lg:max-xl:hidden">Ctrl K</kbd>
          </button>
          <ThemeToggle />
          <UserMenu />
          <MobileNav className="lg:hidden" />
        </div>
      </div>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </header>
  );
}
