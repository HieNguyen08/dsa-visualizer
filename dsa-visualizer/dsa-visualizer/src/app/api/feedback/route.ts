import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { enforceRateLimit, parseBody, requireUser, route } from '@/lib/server/api';
import { feedbackSchema } from '@/lib/validations';

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  await enforceRateLimit(`feedback:${user.id}`, 10, 60 * 60);
  const input = await parseBody(request, feedbackSchema);
  const feedback = await prisma.feedback.create({ data: { ...input, authorId: user.id }, select: { id: true } });
  return NextResponse.json(feedback, { status: 201 });
});
