// JSON shapes returned by the API. Dates are ISO strings. Contract: docs/API.md
import type { ROLES, POST_CATEGORIES, FEEDBACK_STATUSES, FEEDBACK_TYPES, PRIORITIES } from './validations';

export type RoleName = (typeof ROLES)[number] | 'GUEST';
export type PostCategoryName = (typeof POST_CATEGORIES)[number];

export interface AuthorDto { id: string; username: string; name: string | null; avatar: string | null; role: RoleName }
export interface Page<T> { items: T[]; nextCursor: string | null }

export interface PostDto {
  id: string;
  title: string;
  content: string;
  category: PostCategoryName;
  tags: string[];
  author: AuthorDto;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  canEdit: boolean;
  canDelete: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface CommentDto {
  id: string;
  content: string;
  parentId: string | null;
  author: AuthorDto;
  canDelete: boolean;
  createdAt: string;
}

export interface ProgressItemDto {
  algorithmId: string;
  completed: boolean;
  /** Best quiz score, 0-100. */
  score: number;
  minutes: number;
  attempts: number;
  updatedAt: string;
}
export interface ProgressDto {
  items: ProgressItemDto[];
  bookmarks: string[];
  streak: { current: number; longest: number };
  /** Last 365 days with activity; day is YYYY-MM-DD in UTC. */
  activity: { day: string; count: number }[];
  solvedChallenges: string[];
}
export interface QuizResultDto { score: number; correct: boolean[]; correctAnswers: number[]; explanations: string[] }

export interface MeDto {
  id: string;
  email: string;
  username: string;
  name: string | null;
  bio: string | null;
  avatar: string | null;
  role: RoleName;
  hasPassword: boolean;
  createdAt: string;
}

export interface AdminUserDto {
  id: string;
  email: string;
  username: string;
  name: string | null;
  role: RoleName;
  isActive: boolean;
  completedCount: number;
  createdAt: string;
  lastActiveAt: string | null;
}
export interface AdminFeedbackDto {
  id: string;
  title: string;
  content: string;
  type: (typeof FEEDBACK_TYPES)[number];
  status: (typeof FEEDBACK_STATUSES)[number];
  priority: (typeof PRIORITIES)[number];
  author: AuthorDto;
  createdAt: string;
}
export interface AdminStatsDto {
  totalUsers: number;
  activeUsers7d: number;
  totalPosts: number;
  openFeedback: number;
  completedLessons: number;
  /** Last 14 UTC days, zero-filled, oldest first. */
  dailyActiveUsers: { day: string; count: number }[];
  popularAlgorithms: { algorithmId: string; learners: number }[];
}
