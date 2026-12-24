import { enforceRateLimit, noContent, requireUser, route } from '@/lib/server/api';
import { setBookmark } from '@/lib/server/progress';

interface Context {
  params: Promise<{ algorithmId: string }>;
}

const handler = (saved: boolean) =>
  route(async (_request: Request, { params }: Context) => {
    const user = await requireUser();
    await enforceRateLimit(`bookmark:${user.id}`, 60, 60);
    await setBookmark(user.id, (await params).algorithmId, saved);
    return noContent();
  });

export const PUT = handler(true);
export const DELETE = handler(false);
