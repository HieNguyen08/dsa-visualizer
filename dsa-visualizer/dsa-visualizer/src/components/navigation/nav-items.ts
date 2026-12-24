import { ALGORITHMS, CATEGORIES, type Category } from '@/lib/algorithms';

export const LESSON_GROUPS = (Object.keys(CATEGORIES) as Category[]).map((id) => ({
  id,
  label: CATEGORIES[id],
  items: ALGORITHMS.filter((a) => a.category === id),
}));

/** Top-level pages, in navbar order. */
export const PAGES = [
  { href: '/dashboard', label: 'Tiến độ', description: 'Bài đang học, chuỗi ngày học và bài đã lưu' },
  { href: '/learn', label: 'Hướng dẫn', description: 'Bài hướng dẫn từng bước kèm câu hỏi' },
  { href: '/playground', label: 'Thực hành', description: 'Viết code và chạy bộ test trong trình duyệt' },
  { href: '/profiler', label: 'Đo hiệu năng', description: 'Đo thời gian chạy khi dữ liệu lớn dần' },
  { href: '/community', label: 'Cộng đồng', description: 'Hỏi đáp và thảo luận' },
  { href: '/ai-assistant', label: 'Trợ lý AI', description: 'Hỏi về thuật toán và cấu trúc dữ liệu' },
] as const;

export const isLessonPath = (path: string) => path === '/visualizer' || ALGORITHMS.some((a) => a.href === path);
