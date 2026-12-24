import { NextResponse } from 'next/server';
import { enforceRateLimit, idParam, requireUser, route, type IdContext } from '@/lib/server/api';
import { setLike } from '@/lib/server/posts';

const handler = (liked: boolean) =>
  route(async (_request: Request, context: IdContext) => {
    const user = await requireUser();
    await enforceRateLimit(`like:${user.id}`, 60, 60);
    return NextResponse.json(await setLike(user, await idParam(context), liked));
  });

export const PUT = handler(true);
export const DELETE = handler(false);
