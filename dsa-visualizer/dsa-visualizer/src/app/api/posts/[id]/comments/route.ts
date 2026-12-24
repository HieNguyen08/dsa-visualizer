import { NextResponse } from 'next/server';
import {
  enforceRateLimit,
  getCurrentUser,
  idParam,
  parseBody,
  parseQuery,
  requireUser,
  route,
  type IdContext,
} from '@/lib/server/api';
import { createComment, listComments } from '@/lib/server/posts';
import { createCommentSchema, listPostsQuery } from '@/lib/validations';

export const GET = route(async (request: Request, context: IdContext) => {
  const { cursor } = parseQuery(request, listPostsQuery.pick({ cursor: true }));
  return NextResponse.json(await listComments(await idParam(context), cursor, await getCurrentUser()));
});

export const POST = route(async (request: Request, context: IdContext) => {
  const user = await requireUser();
  await enforceRateLimit(`comment:${user.id}`, 30, 10 * 60);
  const input = await parseBody(request, createCommentSchema);
  return NextResponse.json(await createComment(user, await idParam(context), input), { status: 201 });
});
