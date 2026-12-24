# API

Mọi endpoint trả JSON; lỗi có dạng `{ "message": string, "issues"?: [{ "path", "message" }] }`.
Request có body phải dùng `Content-Type: application/json`. Schema đầu vào nằm trong
`src/lib/validations.ts`, kiểu dữ liệu trả về trong `src/lib/api-types.ts`.

Phân trang dùng con trỏ: gửi `?cursor=<nextCursor>`; `nextCursor: null` là hết dữ liệu.

| Endpoint | Quyền | Mô tả |
| --- | --- | --- |
| `POST /api/auth/register` | công khai | `registerSchema` → 201 `{ message }` |
| `GET /api/health` | công khai | `{ status: "ok" }`, hoặc 503 khi mất kết nối DB |
| `GET /api/posts` | công khai | `listPostsQuery` → `Page<PostDto>` |
| `POST /api/posts` | đăng nhập | `createPostSchema` → 201 `PostDto`; `ANNOUNCEMENT` chỉ dành cho TEACHER/ADMIN |
| `GET /api/posts/:id` | công khai | `PostDto` |
| `PATCH /api/posts/:id` | tác giả | `updatePostSchema` → `PostDto` |
| `DELETE /api/posts/:id` | tác giả, ADMIN | 204 |
| `PUT`, `DELETE /api/posts/:id/like` | đăng nhập | idempotent → `{ likeCount, likedByMe }` |
| `GET /api/posts/:id/comments` | công khai | `Page<CommentDto>`, cũ nhất trước |
| `POST /api/posts/:id/comments` | đăng nhập | `createCommentSchema` → 201 `CommentDto` |
| `DELETE /api/comments/:id` | tác giả, ADMIN | 204, xóa cả câu trả lời |
| `GET /api/progress` | đăng nhập | `ProgressDto` |
| `POST /api/progress` | đăng nhập | `progressSchema` → `ProgressItemDto`; phút được cộng dồn |
| `PUT`, `DELETE /api/bookmarks/:algorithmId` | đăng nhập | 204 |
| `POST /api/quiz` | đăng nhập | `quizResultSchema` → `QuizResultDto`; server chấm điểm, ≥ 75 là hoàn thành |
| `POST /api/submissions` | đăng nhập | `submissionSchema` → 201 `{ id, status }` |
| `POST /api/feedback` | đăng nhập | `feedbackSchema` → 201 `{ id }` |
| `GET`, `PATCH`, `DELETE /api/me` | đăng nhập | `MeDto`; `updateProfileSchema`; `deleteAccountSchema` → 204 |
| `POST /api/me/password` | đăng nhập | `changePasswordSchema` → 204, thu hồi mọi phiên |
| `POST /api/ai/chat` | đăng nhập | `chatSchema` → stream `text/plain`; header `X-AI-Mode: live` hoặc `offline` |
| `GET /api/admin/stats` | ADMIN | `AdminStatsDto` |
| `GET /api/admin/users` | ADMIN | `adminListQuery` → `Page<AdminUserDto>` |
| `PATCH /api/admin/users/:id` | ADMIN | `adminUserUpdateSchema` → `AdminUserDto`; không thể tự sửa chính mình |
| `GET /api/admin/feedback` | ADMIN | `adminListQuery` → `Page<AdminFeedbackDto>` |
| `PATCH /api/admin/feedback/:id` | ADMIN | `adminFeedbackUpdateSchema` → `AdminFeedbackDto` |

Bài thực hành chạy trong trình duyệt của người học, nên kết quả `submissions` là tự báo cáo và
không được dùng cho xếp hạng hay cấp quyền.
