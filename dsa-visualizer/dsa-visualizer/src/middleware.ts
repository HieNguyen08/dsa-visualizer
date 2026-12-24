import { NextResponse, type NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Learning content is public. This is only a UX redirect for signed-in areas:
// every API route and admin page re-checks the user against the database.
export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request });
  const { pathname, search } = request.nextUrl;

  // A revoked session leaves an empty token behind.
  if (!token?.sub) {
    const url = new URL('/auth/signin', request.url);
    url.searchParams.set('callbackUrl', pathname + search);
    return NextResponse.redirect(url);
  }
  if (pathname.startsWith('/admin') && token.role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/dashboard?error=unauthorized', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/profile/:path*'],
};
