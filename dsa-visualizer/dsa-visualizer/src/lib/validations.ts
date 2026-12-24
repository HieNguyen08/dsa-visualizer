import { z } from 'zod';

const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Email không hợp lệ'));
// bcrypt only reads the first 72 bytes, so longer passwords would be silently truncated.
const password = z
  .string()
  .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
  .refine((v) => new TextEncoder().encode(v).length <= 72, 'Mật khẩu quá dài (tối đa 72 byte)');
const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,30}$/, 'Tên người dùng gồm 3–30 ký tự: chữ thường, số hoặc dấu gạch dưới');
const name = z.string().trim().min(1, 'Vui lòng nhập họ tên').max(80);

export const signInSchema = z.object({ email, password: z.string().min(1).max(200) });
export const registerSchema = z.object({ name, username, email, password });
export const updateProfileSchema = z.object({ name, bio: z.string().trim().max(300).nullable() }).partial();
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(200), newPassword: password });
export const deleteAccountSchema = z.object({ confirmUsername: z.string() });

export const POST_CATEGORIES = ['DISCUSSION', 'QUESTION', 'TUTORIAL', 'ANNOUNCEMENT', 'BUG_REPORT'] as const;
export const ROLES = ['USER', 'TEACHER', 'ADMIN'] as const;
export const FEEDBACK_TYPES = ['BUG_REPORT', 'FEATURE_REQUEST', 'GENERAL', 'UI_UX', 'PERFORMANCE'] as const;
export const FEEDBACK_STATUSES = ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'] as const;
export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;

const tag = z.string().trim().toLowerCase().regex(/^[\p{L}\p{N}-]{1,30}$/u, 'Thẻ chỉ gồm chữ, số và dấu gạch ngang');
export const createPostSchema = z.object({
  title: z.string().trim().min(5, 'Tiêu đề cần ít nhất 5 ký tự').max(150),
  content: z.string().trim().min(10, 'Nội dung cần ít nhất 10 ký tự').max(10_000),
  category: z.enum(POST_CATEGORIES).default('DISCUSSION'),
  tags: z.array(tag).max(5, 'Tối đa 5 thẻ').default([]).transform((t) => [...new Set(t)]),
});
export const updatePostSchema = z.object({
  title: createPostSchema.shape.title,
  content: createPostSchema.shape.content,
}).partial();
export const createCommentSchema = z.object({
  content: z.string().trim().min(1, 'Bình luận không được để trống').max(3_000),
  parentId: z.string().max(40).nullish(),
});

const cursor = z.string().max(40).optional();
export const listPostsQuery = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(POST_CATEGORIES).optional(),
  tag: z.string().trim().toLowerCase().max(30).optional(),
  sort: z.enum(['new', 'top']).default('new'),
  cursor,
});

export const progressSchema = z.object({
  algorithmId: z.string().max(60),
  completed: z.boolean().optional(),
  minutes: z.number().int().min(0).max(60).default(0),
});
export const quizResultSchema = z.object({
  algorithmId: z.string().max(60),
  answers: z.array(z.number().int().min(0).max(9)).max(20),
});
export const submissionSchema = z.object({
  challengeId: z.string().max(60),
  code: z.string().min(1).max(20_000),
  testsPassed: z.number().int().min(0).max(100),
  totalTests: z.number().int().min(1).max(100),
  executionTime: z.number().min(0).max(60_000).nullish(),
});
export const feedbackSchema = z.object({
  title: z.string().trim().min(5, 'Tiêu đề cần ít nhất 5 ký tự').max(150),
  content: z.string().trim().min(10, 'Nội dung cần ít nhất 10 ký tự').max(3_000),
  type: z.enum(FEEDBACK_TYPES).default('GENERAL'),
});
export const adminUserUpdateSchema = z.object({ role: z.enum(ROLES), isActive: z.boolean() }).partial();
export const adminFeedbackUpdateSchema = z
  .object({ status: z.enum(FEEDBACK_STATUSES), priority: z.enum(PRIORITIES) })
  .partial();
export const adminListQuery = z.object({ q: z.string().trim().max(100).optional(), cursor });

export const chatSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(8_000) }))
    .min(1)
    .max(20)
    .refine((m) => m[m.length - 1].role === 'user', 'Tin nhắn cuối phải của người dùng'),
});
