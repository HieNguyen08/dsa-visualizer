import 'server-only';
import type { Page } from '@/lib/api-types';
import { ApiError } from './api';

export const PAGE_SIZE = 20;

export interface Position {
  createdAt: Date;
  id: string;
  /** Only for lists ranked by likes. */
  likes?: number;
}

// Cursors carry the sort key rather than only an id, so a page still loads when the
// row it points at has been deleted. Base 36 keeps them inside the 40-character limit.
export function encodeCursor({ createdAt, id, likes }: Position): string {
  const parts = [createdAt.getTime().toString(36), id];
  if (likes !== undefined) parts.push(likes.toString(36));
  return parts.join('.');
}

export function decodeCursor(cursor: string | undefined, ranked = false): Position | null {
  if (!cursor) return null;
  const match = /^([0-9a-z]{1,9})\.([\w-]{1,30})(?:\.([0-9a-z]{1,5}))?$/.exec(cursor);
  const createdAt = new Date(match ? parseInt(match[1], 36) : NaN);
  if (!match || Number.isNaN(createdAt.getTime()) || Boolean(match[3]) !== ranked) {
    throw new ApiError(400, 'Con trỏ phân trang không hợp lệ');
  }
  return { createdAt, id: match[2], likes: ranked ? parseInt(match[3], 36) : undefined };
}

/** Prisma filter for rows strictly after `position` when ordering by createdAt, then id. */
export function afterPosition(position: Position | null, direction: 'asc' | 'desc') {
  if (!position) return {};
  const op = direction === 'asc' ? 'gt' : 'lt';
  return {
    OR: [
      { createdAt: { [op]: position.createdAt } },
      { createdAt: position.createdAt, id: { [op]: position.id } },
    ],
  };
}

/** Expects PAGE_SIZE + 1 rows; the extra one only signals that another page exists. */
export function toPage<Row extends Position, T>(rows: Row[], map: (row: Row) => T): Page<T> {
  const items = rows.slice(0, PAGE_SIZE);
  return {
    items: items.map(map),
    nextCursor: rows.length > PAGE_SIZE ? encodeCursor(items[items.length - 1]) : null,
  };
}

/** Escapes LIKE wildcards; Prisma's `contains` passes them through. */
export const escapeLike = (text: string) => text.replace(/[\\%_]/g, '\\$&');
