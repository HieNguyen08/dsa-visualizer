import Link from 'next/link';

const LINKS = [
  { href: '/visualizer', label: 'Tất cả bài học' },
  { href: '/learn', label: 'Bài hướng dẫn' },
  { href: '/playground', label: 'Thực hành' },
  { href: '/community', label: 'Cộng đồng' },
  { href: '/privacy', label: 'Quyền riêng tư' },
];

export function Footer() {
  return (
    <footer className="mt-16 border-t">
      <div className="container flex flex-col gap-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>DSA Visualizer. Học thuật toán bằng cách nhìn chúng chạy.</p>
        <nav aria-label="Chân trang">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-foreground hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
