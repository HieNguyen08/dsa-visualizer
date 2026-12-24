import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: 'ok' }, { headers });
  } catch (error) {
    console.error('Health check failed', error);
    return NextResponse.json({ message: 'Không kết nối được cơ sở dữ liệu' }, { status: 503, headers });
  }
}
