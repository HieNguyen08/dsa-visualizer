import Link from 'next/link';
import { LiveSort } from '@/components/landing/live-sort';
import { LESSON_GROUPS } from '@/components/navigation/nav-items';
import { Button } from '@/components/ui/button';
import { ALGORITHMS } from '@/lib/algorithms';

const STEPS = [
  {
    title: 'Xem nó chạy',
    text: 'Nhập dữ liệu của bạn, chạy tự động hoặc tua từng bước. Màu sắc cho biết phần tử nào đang được so sánh, đổi chỗ hay đã xong.',
    href: '/visualizer',
    link: 'Chọn một bài',
  },
  {
    title: 'Kiểm tra lại mình',
    text: 'Mỗi hướng dẫn kết thúc bằng vài câu hỏi. Đạt từ 80 điểm là bài được tính hoàn thành.',
    href: '/learn',
    link: 'Mở hướng dẫn',
  },
  {
    title: 'Tự viết ra',
    text: 'Cài đặt thuật toán bằng JavaScript và chạy bộ test ngay trong trình duyệt.',
    href: '/playground',
    link: 'Viết code',
  },
];

export default function Home() {
  return (
    <>
      <section className="border-b">
        <div className="container grid items-center gap-10 py-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-20">
          <div>
            <h1 className="text-4xl leading-[1.15] font-bold tracking-tight text-balance sm:text-5xl">
              Thuật toán dễ hiểu hơn khi bạn thấy nó chạy
            </h1>
            <p className="mt-5 max-w-prose text-lg text-muted-foreground">
              {ALGORITHMS.length} bài trực quan hóa cấu trúc dữ liệu và giải thuật. Miễn phí, bằng tiếng Việt, không cần tài khoản.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/visualizer">Xem {ALGORITHMS.length} bài học</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/visualizer/stack">Bắt đầu với Stack</Link>
              </Button>
            </div>
          </div>
          <LiveSort />
        </div>
      </section>

      <section className="container py-14 lg:py-20" aria-labelledby="muc-luc">
        <h2 id="muc-luc" className="text-2xl font-bold tracking-tight sm:text-3xl">
          Mục lục
        </h2>
        <p className="mt-2 text-muted-foreground">Kèm độ phức tạp thời gian điển hình của thao tác chính.</p>
        <div className="mt-8 gap-10 sm:columns-2 lg:columns-3">
          {LESSON_GROUPS.map((group) => (
            <section key={group.id} className="mb-8 break-inside-avoid">
              <h3 className="flex items-baseline justify-between border-b pb-2 font-semibold">
                {group.label}
                <span className="font-mono text-sm font-normal text-muted-foreground">{group.items.length}</span>
              </h3>
              <ul className="pt-1">
                {group.items.map((a) => (
                  <li key={a.id}>
                    <Link
                      href={a.href}
                      className="group -mx-2 flex items-baseline justify-between gap-4 rounded px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
                    >
                      {a.title}
                      <span className="shrink-0 font-mono text-xs text-muted-foreground group-hover:text-accent-foreground">
                        {a.complexity}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>

      <section className="border-y bg-muted" aria-labelledby="cach-hoc">
        <div className="container py-14 lg:py-20">
          <h2 id="cach-hoc" className="text-2xl font-bold tracking-tight sm:text-3xl">
            Xem, trả lời, rồi tự viết
          </h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {STEPS.map((step) => (
              <li key={step.href} className="border-t-2 border-primary pt-4">
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-muted-foreground">{step.text}</p>
                <Link
                  href={step.href}
                  className="mt-3 inline-block font-medium text-primary underline-offset-4 hover:underline"
                >
                  {step.link}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container pt-14 lg:pt-20">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Muốn nhớ mình học tới đâu?</h2>
        <p className="mt-2 max-w-prose text-muted-foreground">
          Có tài khoản thì bài đã xong, bài đã lưu và chuỗi ngày học theo bạn trên mọi thiết bị.
        </p>
        <Button asChild variant="outline" className="mt-5">
          <Link href="/dashboard">Xem trang tiến độ</Link>
        </Button>
      </section>
    </>
  );
}
