import type { AdminFeedbackDto, PostCategoryName, RoleName } from '@/lib/api-types';

export const POST_CATEGORY_LABELS: Record<PostCategoryName, string> = {
  DISCUSSION: 'Thảo luận',
  QUESTION: 'Hỏi đáp',
  TUTORIAL: 'Hướng dẫn',
  ANNOUNCEMENT: 'Thông báo',
  BUG_REPORT: 'Báo lỗi',
};
export const ROLE_LABELS: Record<RoleName, string> = {
  GUEST: 'Khách',
  USER: 'Thành viên',
  TEACHER: 'Giáo viên',
  ADMIN: 'Quản trị viên',
};
export const FEEDBACK_TYPE_LABELS: Record<AdminFeedbackDto['type'], string> = {
  GENERAL: 'Góp ý chung',
  BUG_REPORT: 'Báo lỗi',
  FEATURE_REQUEST: 'Đề xuất tính năng',
  UI_UX: 'Giao diện, trải nghiệm',
  PERFORMANCE: 'Hiệu năng',
};
export const FEEDBACK_STATUS_LABELS: Record<AdminFeedbackDto['status'], string> = {
  PENDING: 'Chờ xử lý',
  IN_PROGRESS: 'Đang xử lý',
  RESOLVED: 'Đã xử lý',
  REJECTED: 'Từ chối',
};
export const PRIORITY_LABELS: Record<AdminFeedbackDto['priority'], string> = {
  LOW: 'Thấp',
  MEDIUM: 'Trung bình',
  HIGH: 'Cao',
  CRITICAL: 'Khẩn cấp',
};

const relative = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' });
const absolute = new Intl.DateTimeFormat('vi', { dateStyle: 'medium' });

export const formatDate = (iso: string) => absolute.format(new Date(iso));

export function timeAgo(iso: string): string {
  const seconds = Math.min(0, (new Date(iso).getTime() - Date.now()) / 1000);
  if (seconds > -60) return 'vừa xong';
  if (seconds > -3600) return relative.format(Math.round(seconds / 60), 'minute');
  if (seconds > -86_400) return relative.format(Math.round(seconds / 3600), 'hour');
  if (seconds > -7 * 86_400) return relative.format(Math.round(seconds / 86_400), 'day');
  return formatDate(iso);
}
