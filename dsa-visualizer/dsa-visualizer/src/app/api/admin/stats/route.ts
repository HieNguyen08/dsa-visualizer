import { NextResponse } from 'next/server';
import { getStats } from '@/lib/server/admin';
import { requireRole, route } from '@/lib/server/api';

export const GET = route(async () => {
  await requireRole('ADMIN');
  return NextResponse.json(await getStats());
});
