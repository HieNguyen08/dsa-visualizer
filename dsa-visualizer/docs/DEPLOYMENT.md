# Triển khai

Ứng dụng nằm ở `dsa-visualizer/dsa-visualizer` tính từ gốc repo. Cần Node.js ≥ 20.9 và PostgreSQL.

## Biến môi trường

Danh sách đầy đủ ở `.env.example`.

| Biến | Bắt buộc | Ghi chú |
| --- | --- | --- |
| `DATABASE_URL` | có | |
| `NEXTAUTH_URL` | có | URL công khai, dùng `https://` ở production |
| `NEXTAUTH_SECRET` | có | `openssl rand -base64 32`; đổi giá trị sẽ đăng xuất mọi người |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | không | Callback: `<NEXTAUTH_URL>/api/auth/callback/google` |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | không | Callback: `<NEXTAUTH_URL>/api/auth/callback/github` |
| `ANTHROPIC_API_KEY`, `AI_MODEL` | không | Thiếu một trong hai thì trợ lý trả lời ngoại tuyến từ danh mục bài học |

## Vercel

1. Đặt **Root Directory** là `dsa-visualizer/dsa-visualizer`.
2. Thêm các biến môi trường ở trên.
3. Chạy migration trên database production trước khi phát hành bản mới (xem [DATABASE.md](DATABASE.md)).

## Tự vận hành

```bash
npm ci
```

```bash
npm run db:deploy
```

```bash
npm run build
```

```bash
npm start
```

Đặt ứng dụng sau reverse proxy có HTTPS. Proxy phải thêm địa chỉ thật của client
vào cuối `X-Forwarded-For`, vì giới hạn tần suất theo IP dùng mục cuối cùng của header này.

Kiểm tra sức khỏe: `GET /api/health` trả 200, hoặc 503 khi mất kết nối database.
