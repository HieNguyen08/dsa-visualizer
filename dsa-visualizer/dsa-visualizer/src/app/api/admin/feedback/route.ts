import { NextResponse } from 'next/server';
import { listFeedback } from '@/lib/server/admin';
import { parseQuery, requireRole, route } from '@/lib/server/api';
import { adminListQuery } from '@/lib/validations';

export const GET = route(async (request: Request) => {
  await requireRole('ADMIN');
  return NextResponse.json(await listFeedback(parseQuery(request, adminListQuery)));
});
