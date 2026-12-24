import { NextResponse } from 'next/server';
import {
  enforceRateLimit,
  getCurrentUser,
  idParam,
  noContent,
  parseBody,
  requireUser,
  route,
  type IdContext,
} from '@/lib/server/api';
import { deletePost, getPost, updatePost } from '@/lib/server/posts';
import { updatePostSchema } from '@/lib/validations';

export const GET = route(async (_request: Request, context: IdContext) =>
  NextResponse.json(await getPost(await idParam(context), await getCurrentUser())),
);

export const PATCH = route(async (request: Request, context: IdContext) => {
  const user = await requireUser();
  await enforceRateLimit(`post-edit:${user.id}`, 60, 10 * 60);
  const input = await parseBody(request, updatePostSchema);
  return NextResponse.json(await updatePost(user, await idParam(context), input));
});

export const DELETE = route(async (_request: Request, context: IdContext) => {
  const user = await requireUser();
  await enforceRateLimit(`post-edit:${user.id}`, 60, 10 * 60);
  await deletePost(user, await idParam(context));
  return noContent();
});
