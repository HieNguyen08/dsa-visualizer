import { NextResponse } from 'next/server';
import { updateUser } from '@/lib/server/admin';
import { enforceRateLimit, idParam, parseBody, requireRole, route, type IdContext } from '@/lib/server/api';
import { adminUserUpdateSchema } from '@/lib/validations';

export const PATCH = route(async (request: Request, context: IdContext) => {
  const admin = await requireRole('ADMIN');
  await enforceRateLimit(`admin:${admin.id}`, 120, 60);
  const input = await parseBody(request, adminUserUpdateSchema);
  return NextResponse.json(await updateUser(admin, await idParam(context), input));
});
