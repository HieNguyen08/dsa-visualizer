import { NextResponse } from 'next/server';
import { enforceRateLimit, parseBody, requireUser, route } from '@/lib/server/api';
import { gradeQuiz } from '@/lib/server/progress';
import { quizResultSchema } from '@/lib/validations';

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  await enforceRateLimit(`quiz:${user.id}`, 30, 10 * 60);
  return NextResponse.json(await gradeQuiz(user.id, await parseBody(request, quizResultSchema)));
});
