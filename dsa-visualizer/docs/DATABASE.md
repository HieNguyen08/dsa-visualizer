# Cơ sở dữ liệu

PostgreSQL, truy cập qua Prisma. Nguồn chuẩn là `dsa-visualizer/prisma/schema.prisma`; mọi thay đổi
đi qua migration trong `prisma/migrations`. Không dùng `prisma db push` cho database có dữ liệu thật.

## Các bảng

| Bảng | Vai trò |
| --- | --- |
| `users`, `accounts` | Người dùng và liên kết OAuth. `password` rỗng với tài khoản chỉ dùng OAuth |
| `progress`, `bookmarks`, `activity_days` | Tiến độ từng bài, bài đã lưu, hoạt động theo ngày (UTC) để tính chuỗi ngày học |
| `code_submissions` | Kết quả bài thực hành, do trình duyệt tự báo cáo |
| `posts`, `comments`, `likes`, `post_tags` | Cộng đồng |
| `feedback` | Góp ý gửi quản trị viên |
| `audit_logs` | Thao tác của quản trị viên |
| `rate_limits` | Bộ đếm giới hạn tần suất, dùng chung giữa các instance |
| `analytics` | Có từ schema cũ, hiện chưa được ghi |

Danh mục bài học không nằm trong database mà ở `src/lib/algorithms.ts`. Trường `id` ở đó được lưu trong
`progress` và `bookmarks`, nên không đổi `id` của bài đã phát hành.

## Database mới

```bash
npm run db:deploy
```

## Nâng cấp database đã tạo bằng `db push`

Sao lưu trước, rồi đánh dấu schema cũ là đã áp dụng để Prisma chỉ chạy phần nâng cấp:

```bash
pg_dump "$DATABASE_URL" > backup.sql
```

```bash
npx prisma migrate resolve --applied 0_init
```

```bash
npm run db:deploy
```

Migration nâng cấp chỉ thêm bảng, cột và chỉ mục; nó không xóa dữ liệu. Ràng buộc duy nhất mới trên
`post_tags (postId, name)` sẽ báo lỗi nếu một bài viết đang có hai thẻ trùng tên.

## Thay đổi schema

```bash
npm run db:migrate -- --name ten_thay_doi
```

## Tài khoản quản trị

Đặt `SEED_ADMIN_EMAIL` và `SEED_ADMIN_PASSWORD` trong `.env`, rồi:

```bash
npm run db:seed
```
