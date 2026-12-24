import { expect, it, vi } from 'vitest';
import { DELETE as deleteComment } from '@/app/api/comments/[id]/route';
import { GET as listComments, POST as createComment } from '@/app/api/posts/[id]/comments/route';
import { DELETE as unlike, PUT as like } from '@/app/api/posts/[id]/like/route';
import { DELETE as deletePost, GET as getPost, PATCH as patchPost } from '@/app/api/posts/[id]/route';
import { GET as listPosts, POST as createPost } from '@/app/api/posts/route';
import type { CommentDto, Page, PostDto } from '@/lib/api-types';
import { prisma } from '@/lib/prisma';
import { createUser, describeDb } from '../helpers/db';
import { request, withId } from '../helpers/http';
import { signInAs } from '../helpers/session';

vi.mock('next-auth', async () => ({ getServerSession: (await import('../helpers/session')).getServerSession }));

const draft = { title: 'Hỏi về Stack', content: 'Khi nào nên dùng Stack?', tags: ['Stack', 'stack'] };

async function readAll<T>(load: (query: string) => Promise<Response>): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | null = null;
  do {
    const response = await load(cursor ? `cursor=${encodeURIComponent(cursor)}` : '');
    expect(response.status).toBe(200);
    const page = (await response.json()) as Page<T>;
    items.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return items;
}

describeDb('community API', () => {
  it('requires sign-in for writes and hides private author fields', async () => {
    signInAs(null);
    expect((await createPost(request('POST', '/api/posts', draft))).status).toBe(401);

    const author = await createUser();
    signInAs(author);
    const created = await createPost(request('POST', '/api/posts', draft));
    expect(created.status).toBe(201);
    const post: PostDto = await created.json();
    expect(post).toMatchObject({ tags: ['stack'], canEdit: true, canDelete: true, likedByMe: false });

    signInAs(null);
    const response = await getPost(request('GET', '/'), withId(post.id));
    expect(response.headers.get('cache-control')).toContain('no-store');
    const text = await response.text();
    expect(text).not.toContain(author.email);
    expect(text).not.toContain('password');
    expect(JSON.parse(text)).toMatchObject({ canEdit: false, canDelete: false });
  });

  it('keeps other users and admins out of posts they do not own', async () => {
    const [author, other, admin] = [await createUser(), await createUser(), await createUser({ role: 'ADMIN' })];
    const post = await prisma.post.create({ data: { title: 'Bài viết', content: 'Nội dung', authorId: author.id } });
    const patch = () => patchPost(request('PATCH', '/', { title: 'Đã bị sửa' }), withId(post.id));

    signInAs(other);
    expect((await patch()).status).toBe(403);
    expect((await deletePost(request('DELETE', '/'), withId(post.id))).status).toBe(403);
    signInAs(admin);
    expect((await patch()).status).toBe(403);
    expect((await deletePost(request('DELETE', '/'), withId(post.id))).status).toBe(204);
    expect(await prisma.auditLog.findMany()).toMatchObject([
      { actorId: admin.id, action: 'post.delete', targetId: post.id },
    ]);
    expect((await deletePost(request('DELETE', '/'), withId(post.id))).status).toBe(404);
  });

  it('reserves announcements for teachers and admins', async () => {
    const body = { ...draft, category: 'ANNOUNCEMENT' };
    signInAs(await createUser());
    expect((await createPost(request('POST', '/', body))).status).toBe(403);
    signInAs(await createUser({ role: 'TEACHER' }));
    expect((await createPost(request('POST', '/', body))).status).toBe(201);
  });

  it('makes likes idempotent, even when concurrent', async () => {
    const user = await createUser();
    const post = await prisma.post.create({ data: { title: 'a', content: 'b', authorId: user.id } });
    signInAs(user);
    await Promise.all(Array.from({ length: 4 }, () => like(request('PUT', '/'), withId(post.id))));
    expect(await (await like(request('PUT', '/'), withId(post.id))).json()).toEqual({ likeCount: 1, likedByMe: true });
    await unlike(request('DELETE', '/'), withId(post.id));
    expect(await (await unlike(request('DELETE', '/'), withId(post.id))).json()).toEqual({ likeCount: 0, likedByMe: false });
    expect((await like(request('PUT', '/'), withId('missing'))).status).toBe(404);
  });

  it('pages through both orders without gaps, surviving ties and deleted cursors', async () => {
    const user = await createUser();
    const fan = await createUser();
    const createdAt = new Date('2026-01-01T00:00:00.123Z');
    await prisma.post.createMany({
      data: Array.from({ length: 45 }, (_, i) => ({
        id: `post-${String(i).padStart(2, '0')}`,
        title: `Bài ${i}`,
        content: 'Nội dung',
        authorId: user.id,
        // Groups of three share a timestamp.
        createdAt: new Date(createdAt.getTime() + Math.floor(i / 3) * 1000),
      })),
    });
    await prisma.like.createMany({ data: ['post-03', 'post-40'].map((postId) => ({ postId, userId: fan.id })) });
    signInAs(null);

    const newest = await readAll<PostDto>((q) => listPosts(request('GET', `/api/posts?${q}`)));
    const expected = Array.from({ length: 45 }, (_, i) => `post-${String(44 - i).padStart(2, '0')}`);
    expect(newest.map((p) => p.id)).toEqual(expected);

    const top = await readAll<PostDto>((q) => listPosts(request('GET', `/api/posts?sort=top&${q}`)));
    expect(top.map((p) => p.id)).toEqual(['post-40', 'post-03', ...expected.filter((id) => !['post-40', 'post-03'].includes(id))]);

    const first: Page<PostDto> = await (await listPosts(request('GET', '/api/posts'))).json();
    await prisma.post.delete({ where: { id: first.items[19].id } });
    const second: Page<PostDto> = await (await listPosts(request('GET', `/api/posts?cursor=${first.nextCursor}`))).json();
    expect(second.items[0].id).toBe(expected[20]);

    expect((await listPosts(request('GET', '/api/posts?cursor=nonsense'))).status).toBe(400);
    expect((await listPosts(request('GET', `/api/posts?sort=top&cursor=${first.nextCursor}`))).status).toBe(400);
  });

  it('filters by text, tag and category, taking wildcards literally', async () => {
    signInAs(await createUser());
    await createPost(request('POST', '/', draft));
    await createPost(request('POST', '/', { title: 'Đạt 100% test', content: 'Kết quả rất tốt', category: 'TUTORIAL' }));
    const titles = async (query: string) => {
      const page: Page<PostDto> = await (await listPosts(request('GET', `/api/posts?${query}`))).json();
      return page.items.map((p) => p.title);
    };
    expect(await titles('q=%25')).toEqual(['Đạt 100% test']);
    expect(await titles(`q=${encodeURIComponent('KHI NÀO')}`)).toEqual(['Hỏi về Stack']);
    expect(await titles('tag=STACK')).toEqual(['Hỏi về Stack']);
    expect(await titles('category=TUTORIAL')).toEqual(['Đạt 100% test']);
    expect(await titles("q=')--")).toEqual([]);
  });

  it('threads comments one level deep within one post', async () => {
    const [author, other] = [await createUser(), await createUser()];
    const [a, b] = await Promise.all(
      ['a', 'b'].map((title) => prisma.post.create({ data: { title, content: title, authorId: author.id } })),
    );
    signInAs(author);
    const add = (postId: string, parentId?: string) =>
      createComment(request('POST', '/', { content: 'Xin chào', parentId }), withId(postId));
    const root: CommentDto = await (await add(a.id)).json();
    const reply: CommentDto = await (await add(a.id, root.id)).json();
    const nested: CommentDto = await (await add(a.id, reply.id)).json();
    expect(nested.parentId).toBe(root.id);
    expect((await add(b.id, root.id)).status).toBe(400);
    expect((await add('missing')).status).toBe(404);

    signInAs(other);
    expect((await deleteComment(request('DELETE', '/'), withId(root.id))).status).toBe(403);
    signInAs(author);
    expect((await deleteComment(request('DELETE', '/'), withId(root.id))).status).toBe(204);
    expect(await prisma.comment.count()).toBe(0);
    expect(await prisma.auditLog.count()).toBe(0);
  });

  it('pages comments oldest first', async () => {
    const user = await createUser();
    const post = await prisma.post.create({ data: { title: 'a', content: 'b', authorId: user.id } });
    const createdAt = new Date();
    await prisma.comment.createMany({
      data: Array.from({ length: 41 }, (_, i) => ({
        id: `c-${String(i).padStart(2, '0')}`,
        content: 'x',
        postId: post.id,
        authorId: user.id,
        createdAt,
      })),
    });
    const all = await readAll<CommentDto>((q) => listComments(request('GET', `/?${q}`), withId(post.id)));
    expect(all.map((c) => c.id)).toEqual(Array.from({ length: 41 }, (_, i) => `c-${String(i).padStart(2, '0')}`));
  });
});

describeDb('request parsing', () => {
  it('rejects wrong media types, oversized chunked bodies, NUL and broken JSON', async () => {
    signInAs(await createUser());
    const send = (init: RequestInit & { duplex?: 'half' }) =>
      createPost(new Request('http://localhost/api/posts', { method: 'POST', ...init }));
    const json = { 'content-type': 'application/json' };

    expect((await send({ body: JSON.stringify(draft), headers: { 'content-type': 'text/plain' } })).status).toBe(415);
    expect((await send({ body: '{', headers: json })).status).toBe(400);
    expect((await send({ body: JSON.stringify({ ...draft, title: 'abc\0def' }), headers: json })).status).toBe(400);

    let pulled = 0;
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled++;
        controller.enqueue(new Uint8Array(10_000).fill(97));
      },
    });
    expect((await send({ body: endless, headers: json, duplex: 'half' })).status).toBe(413);
    expect(pulled).toBeLessThan(20);
    expect((await listPosts(request('GET', '/api/posts?q=%00'))).status).toBe(400);
  });

  it('limits writes and tells the client when to retry', async () => {
    signInAs(await createUser());
    const responses = [];
    for (let i = 0; i < 11; i++) responses.push(await createPost(request('POST', '/', draft)));
    expect(responses.map((r) => r.status)).toEqual([...Array(10).fill(201), 429]);
    expect(Number(responses[10].headers.get('retry-after'))).toBeGreaterThan(500);
  });
});
