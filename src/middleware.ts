import { NextRequest, NextResponse } from 'next/server';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Only check API routes
  if (!pathname.startsWith('/api/')) return NextResponse.next();

  // Always allow these
  if (
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/api/socket')
  ) {
    return NextResponse.next();
  }

  // Check that a token exists (format only — actual verification happens in each route handler)
  const token =
    req.cookies.get('starlit-token')?.value ||
    req.headers.get('authorization')?.replace('Bearer ', '');

  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*'],
};
