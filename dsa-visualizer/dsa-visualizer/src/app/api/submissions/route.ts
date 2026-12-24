import { NextResponse } from 'next/server';
import { enforceRateLimit, parseBody, requireUser, route } from '@/lib/server/api';
import { saveSubmission } from '@/lib/server/progress';
import { submissionSchema } from '@/lib/validations';

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  await enforceRateLimit(`submission:${user.id}`, 60, 10 * 60);
  return NextResponse.json(await saveSubmission(user.id, await parseBody(request, submissionSchema)), { status: 201 });
});
