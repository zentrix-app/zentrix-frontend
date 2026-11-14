import { NextResponse, NextRequest } from 'next/server';
import { COOKIE_NAME, defaultLocale, locales, Locale } from '@/i18n/config';

export const ACCESS_TOKEN_COOKIE = 'zentrix_access_token';

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Protect dashboard routes
  if (pathname.startsWith('/dashboard')) {
    const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
    if (!accessToken) {
      const signInUrl = new URL('/auth/sign-in', req.url);
      signInUrl.searchParams.set('redirect_url', pathname);
      return NextResponse.redirect(signInUrl);
    }
  }

  // 2. Redirect authenticated users away from /auth routes to dashboard
  if (pathname.startsWith('/auth')) {
    const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
    if (accessToken) {
      return NextResponse.redirect(new URL('/dashboard/overview', req.url));
    }
  }

  // 3. Redirect root to /dashboard/overview or /auth/sign-in
  if (pathname === '/') {
    const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
    const dest = accessToken ? '/dashboard/overview' : '/auth/sign-in';
    return NextResponse.redirect(new URL(dest, req.url));
  }

  // 3. Locale cookie resolution
  const currentCookie = req.cookies.get(COOKIE_NAME)?.value;

  if (!currentCookie || !locales.includes(currentCookie as Locale)) {
    const res = NextResponse.next();
    res.cookies.set(COOKIE_NAME, defaultLocale, {
      path: '/',
      sameSite: 'lax'
    });
    return res;
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)'
  ]
};
