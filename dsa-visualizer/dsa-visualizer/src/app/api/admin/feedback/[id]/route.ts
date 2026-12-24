import { NextResponse } from 'next/server';
import { updateFeedback } from '@/lib/server/admin';
import { enforceRateLimit, idParam, parseBody, requireRole, route, type IdContext } from '@/lib/server/api';
import { adminFeedbackUpdateSchema } from '@/lib/validations';

export const PATCH = route(async (request: Request, context: IdContext) => {
  const admin = await requireRole('ADMIN');
  await enforceRateLimit(`admin:${admin.id}`, 120, 60);
  const input = await parseBody(request, adminFeedbackUpdateSchema);
  return NextResponse.json(await updateFeedback(admin, await idParam(context), input));
});
