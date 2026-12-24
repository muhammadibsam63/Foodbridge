import { NextResponse } from 'next/server';

const PROTECTED_PREFIXES = ['/donor', '/welfare', '/admin', '/volunteer'];
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const SESSION_COOKIE = 'fb_session';

export function middleware(req) {
  const { pathname } = req.nextUrl;

  // CSRF protection: block cross-site state-changing API calls.
  if (pathname.startsWith('/api/') && MUTATING_METHODS.has(req.method)) {
    // Fetch Metadata: browsers label cross-site requests explicitly.
    if (req.headers.get('sec-fetch-site') === 'cross-site') {
      return NextResponse.json({ error: 'Cross-site request blocked.' }, { status: 403 });
    }
    const origin = req.headers.get('origin');
    if (origin) {
      let originHost = '';
      try {
        originHost = new URL(origin).host;
      } catch {
        // An unparsable Origin on a mutating request is never legitimate.
        return NextResponse.json({ error: 'Cross-site request blocked.' }, { status: 403 });
      }
      const host = req.headers.get('host');
      if (!host || originHost !== host) {
        return NextResponse.json({ error: 'Cross-site request blocked.' }, { status: 403 });
      }
    }
  }

  // Gate dashboard routes behind a session cookie. The dashboard layouts and every API
  // still verify the signed token against the database.
  if (PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token) {
      const url = req.nextUrl.clone();
      url.pathname = '/login';
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/donor/:path*', '/welfare/:path*', '/admin/:path*', '/volunteer/:path*', '/api/:path*'],
};
