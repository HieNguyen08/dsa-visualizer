import { NextResponse } from 'next/server';
import { enforceRateLimit, getCurrentUser, parseBody, parseQuery, requireUser, route } from '@/lib/server/api';
import { createPost, listPosts } from '@/lib/server/posts';
import { createPostSchema, listPostsQuery } from '@/lib/validations';

export const GET = route(async (request: Request) => {
  const query = parseQuery(request, listPostsQuery);
  return NextResponse.json(await listPosts(query, await getCurrentUser()));
});

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  await enforceRateLimit(`post:${user.id}`, 10, 10 * 60);
  const input = await parseBody(request, createPostSchema);
  return NextResponse.json(await createPost(user, input), { status: 201 });
});
