import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Quyền riêng tư',
  description: 'DSA Visualizer lưu dữ liệu gì về bạn và cách xóa chúng.',
};

const SECTIONS: { title: string; items: string[] }[] = [
  {
    title: 'Khi bạn không đăng nhập',
    items: [
      'Bạn xem được mọi bài học. Tiến độ của bạn không được gửi về hay lưu trên máy chủ.',
      'Lựa chọn giao diện sáng hoặc tối được lưu trong trình duyệt của bạn.',
    ],
  },
  {
    title: 'Khi bạn có tài khoản',
    items: [
      'Hồ sơ: email, tên người dùng, họ tên, giới thiệu và ảnh đại diện nếu có. Mật khẩu chỉ được lưu ở dạng băm.',
      'Nếu đăng nhập qua Google hoặc GitHub: mã định danh tài khoản của bạn ở dịch vụ đó.',
      'Việc học: bài đã xem, thời gian học, điểm câu hỏi, bài đã lưu, code đã nộp và những ngày bạn có hoạt động.',
      'Những gì bạn đăng: bài viết, bình luận, lượt thích và góp ý. Bài viết và bình luận hiển thị công khai kèm tên của bạn.',
    ],
  },
  {
    title: 'Cookie và địa chỉ IP',
    items: [
      'Trang web dùng cookie để giữ phiên đăng nhập và chống giả mạo yêu cầu. Không có cookie quảng cáo hay theo dõi.',
      'Địa chỉ IP được dùng tạm thời để giới hạn số lần đăng nhập và gửi yêu cầu.',
    ],
  },
  {
    title: 'Trợ lý AI',
    items: [
      'Khi trợ lý chạy ở chế độ trực tuyến, nội dung cuộc trò chuyện được gửi tới nhà cung cấp mô hình AI để tạo câu trả lời. Đừng nhập thông tin nhạy cảm.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="container py-8 lg:py-12">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Quyền riêng tư</h1>
        {SECTIONS.map((s) => (
          <section key={s.title} className="mt-8">
            <h2 className="text-xl font-semibold">{s.title}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              {s.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
        <section className="mt-8">
          <h2 className="text-xl font-semibold">Sửa hoặc xóa dữ liệu</h2>
          <p className="mt-3">
            Bạn sửa thông tin và xóa tài khoản trong{' '}
            <Link href="/profile" className="font-medium text-primary underline underline-offset-4">
              trang hồ sơ
            </Link>
            . Xóa tài khoản sẽ xóa luôn tiến độ, bài viết và bình luận của bạn.
          </p>
        </section>
      </div>
    </div>
  );
}
