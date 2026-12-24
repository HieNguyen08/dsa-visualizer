# DSA Visualizer

Nền tảng học cấu trúc dữ liệu và thuật toán bằng tiếng Việt: trực quan hóa từng bước, câu hỏi ôn tập,
bài thực hành chấm tự động, theo dõi tiến độ và cộng đồng.

## Chạy trên máy

Cần Node.js ≥ 20.9 và PostgreSQL.

```bash
cp .env.example .env
```

Điền `DATABASE_URL` và `NEXTAUTH_SECRET` trong `.env`, rồi:

```bash
npm run setup
```

```bash
npm run dev
```

Mở <http://localhost:3000>.

## Lệnh thường dùng

| Lệnh | Tác dụng |
| --- | --- |
| `npm run check` | Kiểm tra kiểu, lint và test |
| `npm run build` | Build production |
| `npm run db:migrate` | Tạo migration khi đổi schema |
| `npm run db:deploy` | Áp dụng migration |
| `npm run db:seed` | Tạo tài khoản quản trị từ `.env` |

Các test API cần một database riêng đã chạy migration và có chữ `test` trong tên. Dữ liệu trong đó bị
xóa khi test; nếu thiếu `TEST_DATABASE_URL` thì các test này được bỏ qua.

```bash
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/dsa_test npm test
```

## Cấu trúc

```
prisma/                   Schema, migration, seed
public/sandbox/           Trang cô lập chạy code của người học
src/app/                  Trang và API routes
src/components/           Giao diện
src/lib/algorithms.ts     Danh mục bài học, nguồn duy nhất cho điều hướng và tiến độ
src/lib/viz/              Logic thuật toán thuần, sinh từng bước để trực quan hóa
src/lib/server/           Auth, truy vấn và tiện ích chỉ chạy trên server
src/lib/validations.ts    Schema đầu vào dùng chung cho client và server
tests/                    Vitest
```

### Thêm một bài trực quan hóa

1. Thêm mục vào `src/lib/algorithms.ts`.
2. Viết hàm sinh bước trong `src/lib/viz/<id>.ts` và test đối chiếu với một cách giải đơn giản.
3. Tạo component dùng `useStepPlayer` và `PlayerControls`.
4. Tạo `page.tsx` dùng `VisualizerPage`, và thêm câu hỏi trong `src/lib/server/quizzes.ts`.

Tài liệu thêm: [API](../docs/API.md), [cơ sở dữ liệu](../docs/DATABASE.md), [triển khai](../docs/DEPLOYMENT.md).
