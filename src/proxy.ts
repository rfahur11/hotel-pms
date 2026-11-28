import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth';

// TECH-LOCK: Next.js 16 proxy.ts convention (replaces legacy middleware.ts)
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isPmsApi = pathname.startsWith('/api/pms');
  const isPmsPage = pathname.startsWith('/pms');

  if (!isPmsApi && !isPmsPage) {
    return NextResponse.next();
  }

  // Allow login/logout routes
  if (
    pathname === '/pms/login' ||
    pathname === '/api/pms/auth/login' ||
    pathname === '/api/pms/auth/logout'
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? verifySessionToken(token) : null;

  if (!session) {
    if (isPmsApi) {
      return NextResponse.json(
        { error: 'UNAUTHORIZED', message: 'Staff authentication required.' },
        { status: 401 }
      );
    }
    const loginUrl = new URL('/pms/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Role guard for settings (ADMIN only for mutations; FRONT_DESK cannot PATCH)
  if (
    pathname.startsWith('/api/pms/settings') &&
    request.method !== 'GET' &&
    session.role !== 'ADMIN'
  ) {
    return NextResponse.json(
      { error: 'FORBIDDEN', message: 'Only ADMIN can update hotel settings.' },
      { status: 403 }
    );
  }

  // Role guard for folio / bookings / social-highlights routes (FRONT_DESK or ADMIN only)
  if (
    (pathname.startsWith('/api/pms/folios') ||
      pathname.startsWith('/api/pms/bookings') ||
      pathname.startsWith('/api/pms/social-highlights')) &&
    session.role === 'HOUSEKEEPING'
  ) {
    return NextResponse.json(
      { error: 'FORBIDDEN', message: 'Housekeeping role is not permitted for this operation.' },
      { status: 403 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/pms/:path*', '/api/pms/:path*'],
};
