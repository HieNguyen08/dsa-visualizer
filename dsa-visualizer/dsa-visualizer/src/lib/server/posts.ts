import 'server-only';
import { Prisma, type User } from '@prisma/client';
import type { z } from 'zod';
import type { CommentDto, Page, PostDto } from '@/lib/api-types';
import { prisma } from '@/lib/prisma';
import type { createCommentSchema, createPostSchema, listPostsQuery, updatePostSchema } from '@/lib/validations';
import { ApiError, notFound } from './api';
import { PAGE_SIZE, afterPosition, decodeCursor, encodeCursor, escapeLike, toPage } from './pagination';

type Viewer = Pick<User, 'id' | 'role'> | null;

/** The only user fields that may reach other people. */
export const authorSelect = { id: true, username: true, name: true, avatar: true, role: true } as const;

const canDelete = (viewer: Viewer, authorId: string) => viewer?.id === authorId || viewer?.role === 'ADMIN';

const postSelect = (viewer: Viewer) =>
  ({
    id: true,
    title: true,
    content: true,
    category: true,
    createdAt: true,
    updatedAt: true,
    author: { select: authorSelect },
    tags: { select: { name: true }, orderBy: { name: 'asc' } },
    likes: { where: { userId: viewer?.id ?? '' }, select: { id: true } },
    _count: { select: { likes: true, comments: true } },
  }) satisfies Prisma.PostSelect;

type PostRow = Prisma.PostGetPayload<{ select: ReturnType<typeof postSelect> }>;

const toPostDto = (post: PostRow, viewer: Viewer): PostDto => ({
  id: post.id,
  title: post.title,
  content: post.content,
  category: post.category,
  tags: post.tags.map((t) => t.name),
  author: post.author,
  likeCount: post._count.likes,
  commentCount: post._count.comments,
  likedByMe: post.likes.length > 0,
  canEdit: viewer?.id === post.author.id,
  canDelete: canDelete(viewer, post.author.id),
  createdAt: post.createdAt.toISOString(),
  updatedAt: post.updatedAt.toISOString(),
});

/** Raw SQL picks the page because Prisma cannot seek on an aggregated like count. */
export async function listPosts(query: z.infer<typeof listPostsQuery>, viewer: Viewer): Promise<Page<PostDto>> {
  const ranked = query.sort === 'top';
  const after = decodeCursor(query.cursor, ranked);
  const where = [Prisma.sql`TRUE`];
  if (query.category) where.push(Prisma.sql`p."category" = ${query.category}::"PostCategory"`);
  if (query.tag) {
    where.push(Prisma.sql`EXISTS (SELECT 1 FROM "post_tags" t WHERE t."postId" = p."id" AND t."name" = ${query.tag})`);
  }
  if (query.q) {
    const pattern = `%${escapeLike(query.q)}%`;
    where.push(Prisma.sql`(p."title" ILIKE ${pattern} OR p."content" ILIKE ${pattern})`);
  }
  // Cast from text: the column has no time zone, so a bound Date would be shifted by the session's.
  const createdAt = Prisma.sql`${after?.createdAt.toISOString() ?? ''}::timestamp`;

  let keys: { id: string; createdAt: Date; likes?: number }[];
  if (ranked) {
    keys = await prisma.$queryRaw`
      SELECT * FROM (
        SELECT p."id", p."createdAt",
          (SELECT count(*)::int FROM "likes" l WHERE l."postId" = p."id") AS "likes"
        FROM "posts" p WHERE ${Prisma.join(where, ' AND ')}
      ) ranked
      ${after ? Prisma.sql`WHERE ("likes", "createdAt", "id") < (${after.likes}::int, ${createdAt}, ${after.id})` : Prisma.empty}
      ORDER BY "likes" DESC, "createdAt" DESC, "id" DESC LIMIT ${PAGE_SIZE + 1}`;
  } else {
    if (after) where.push(Prisma.sql`(p."createdAt", p."id") < (${createdAt}, ${after.id})`);
    keys = await prisma.$queryRaw`
      SELECT p."id", p."createdAt" FROM "posts" p WHERE ${Prisma.join(where, ' AND ')}
      ORDER BY p."createdAt" DESC, p."id" DESC LIMIT ${PAGE_SIZE + 1}`;
  }

  const pageKeys = keys.slice(0, PAGE_SIZE);
  const rows = await prisma.post.findMany({
    where: { id: { in: pageKeys.map((k) => k.id) } },
    select: postSelect(viewer),
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  return {
    items: pageKeys.flatMap(({ id }) => {
      const row = byId.get(id);
      return row ? [toPostDto(row, viewer)] : [];
    }),
    nextCursor: keys.length > PAGE_SIZE ? encodeCursor(pageKeys[pageKeys.length - 1]) : null,
  };
}

export async function getPost(id: string, viewer: Viewer): Promise<PostDto> {
  const post = await prisma.post.findUnique({ where: { id }, select: postSelect(viewer) });
  if (!post) throw notFound('Không tìm thấy bài viết');
  return toPostDto(post, viewer);
}

export async function createPost(user: User, input: z.infer<typeof createPostSchema>): Promise<PostDto> {
  if (input.category === 'ANNOUNCEMENT' && user.role !== 'TEACHER' && user.role !== 'ADMIN') {
    throw new ApiError(403, 'Chỉ giảng viên và quản trị viên được đăng thông báo');
  }
  const { tags, ...data } = input;
  const post = await prisma.post.create({
    data: { ...data, authorId: user.id, tags: { create: tags.map((name) => ({ name })) } },
    select: postSelect(user),
  });
  return toPostDto(post, user);
}

export async function updatePost(user: User, id: string, input: z.infer<typeof updatePostSchema>): Promise<PostDto> {
  const current = await getPost(id, user);
  if (!current.canEdit) throw new ApiError(403, 'Bạn chỉ có thể sửa bài viết của mình');
  if (input.title === undefined && input.content === undefined) return current;
  const post = await prisma.post.update({ where: { id }, data: input, select: postSelect(user) });
  return toPostDto(post, user);
}

/** Records moderation only: authors removing their own content is not an admin action. */
const auditDelete = (actor: User, authorId: string, action: string, targetId: string) =>
  actor.id === authorId
    ? []
    : [prisma.auditLog.create({ data: { actorId: actor.id, action, targetId, metadata: { authorId } } })];

export async function deletePost(user: User, id: string) {
  const post = await prisma.post.findUnique({ where: { id }, select: { authorId: true } });
  if (!post) throw notFound('Không tìm thấy bài viết');
  if (!canDelete(user, post.authorId)) throw new ApiError(403, 'Bạn không có quyền xóa bài viết này');
  await prisma.$transaction([
    prisma.post.delete({ where: { id } }),
    ...auditDelete(user, post.authorId, 'post.delete', id),
  ]);
}

export async function setLike(user: User, postId: string, liked: boolean) {
  await requirePost(postId);
  if (liked) await prisma.like.createMany({ data: { userId: user.id, postId }, skipDuplicates: true });
  else await prisma.like.deleteMany({ where: { userId: user.id, postId } });
  return { likeCount: await prisma.like.count({ where: { postId } }), likedByMe: liked };
}

async function requirePost(id: string) {
  if (!(await prisma.post.findUnique({ where: { id }, select: { id: true } }))) {
    throw notFound('Không tìm thấy bài viết');
  }
}

const commentSelect = {
  id: true,
  content: true,
  parentId: true,
  createdAt: true,
  author: { select: authorSelect },
} satisfies Prisma.CommentSelect;

const toCommentDto = (
  comment: Prisma.CommentGetPayload<{ select: typeof commentSelect }>,
  viewer: Viewer,
): CommentDto => ({
  id: comment.id,
  content: comment.content,
  parentId: comment.parentId,
  author: comment.author,
  canDelete: canDelete(viewer, comment.author.id),
  createdAt: comment.createdAt.toISOString(),
});

export async function listComments(postId: string, cursor: string | undefined, viewer: Viewer) {
  await requirePost(postId);
  const rows = await prisma.comment.findMany({
    where: { postId, ...afterPosition(decodeCursor(cursor), 'asc') },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    take: PAGE_SIZE + 1,
    select: commentSelect,
  });
  return toPage(rows, (row) => toCommentDto(row, viewer));
}

export async function createComment(user: User, postId: string, input: z.infer<typeof createCommentSchema>) {
  await requirePost(postId);
  let parentId: string | null = null;
  if (input.parentId) {
    const parent = await prisma.comment.findUnique({
      where: { id: input.parentId },
      select: { id: true, postId: true, parentId: true },
    });
    if (parent?.postId !== postId) throw new ApiError(400, 'Bình luận được trả lời không thuộc bài viết này');
    // Threads are one level deep: a reply to a reply joins the same thread.
    parentId = parent.parentId ?? parent.id;
  }
  const comment = await prisma.comment.create({
    data: { content: input.content, postId, parentId, authorId: user.id },
    select: commentSelect,
  });
  return toCommentDto(comment, user);
}

export async function deleteComment(user: User, id: string) {
  const comment = await prisma.comment.findUnique({ where: { id }, select: { authorId: true } });
  if (!comment) throw notFound('Không tìm thấy bình luận');
  if (!canDelete(user, comment.authorId)) throw new ApiError(403, 'Bạn không có quyền xóa bình luận này');
  await prisma.$transaction([
    prisma.comment.delete({ where: { id } }),
    ...auditDelete(user, comment.authorId, 'comment.delete', id),
  ]);
}
