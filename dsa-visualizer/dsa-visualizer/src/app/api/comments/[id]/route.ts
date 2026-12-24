import { enforceRateLimit, idParam, noContent, requireUser, route, type IdContext } from '@/lib/server/api';
import { deleteComment } from '@/lib/server/posts';

export const DELETE = route(async (_request: Request, context: IdContext) => {
  const user = await requireUser();
  await enforceRateLimit(`comment-delete:${user.id}`, 60, 10 * 60);
  await deleteComment(user, await idParam(context));
  return noContent();
});
