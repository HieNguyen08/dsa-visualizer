import { NextResponse } from 'next/server';
import { enforceRateLimit, parseBody, requireUser, route } from '@/lib/server/api';
import { getProgress, saveProgress } from '@/lib/server/progress';
import { progressSchema } from '@/lib/validations';

export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await getProgress(user.id));
});

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  await enforceRateLimit(`progress:${user.id}`, 60, 60);
  return NextResponse.json(await saveProgress(user.id, await parseBody(request, progressSchema)));
});
