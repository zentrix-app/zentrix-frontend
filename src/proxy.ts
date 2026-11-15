import { NextResponse, NextRequest } from 'next/server';
import { COOKIE_NAME, defaultLocale, locales, Locale } from '@/i18n/config';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';

export const ACCESS_TOKEN_COOKIE = 'zentrix_access_token';
export const REFRESH_TOKEN_COOKIE = 'zentrix_refresh_token';
export const ADMIN_ACCESS_TOKEN_COOKIE = 'zentrix_admin_access_token';
export const ADMIN_REFRESH_TOKEN_COOKIE = 'zentrix_admin_refresh_token';

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Protect admin routes (Super Admin Console)
  if (pathname.startsWith('/admin')) {
    const adminAccessToken = req.cookies.get(ADMIN_ACCESS_TOKEN_COOKIE)?.value;
    const adminRefreshToken = req.cookies.get(ADMIN_REFRESH_TOKEN_COOKIE)?.value;

    if (pathname === '/admin/login') {
      if (adminAccessToken || adminRefreshToken) {
        return NextResponse.redirect(new URL('/admin', req.url));
      }
      return NextResponse.next();
    }

    if (!adminAccessToken) {
      if (adminRefreshToken) {
        try {
          const authBase =
            (SERVICE_CONFIGS.AUTH.baseUrl || 'http://localhost:8080') +
            (SERVICE_CONFIGS.AUTH.prefix || '/api/v1/auth');
          const refreshRes = await fetch(`${authBase}/token/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: adminRefreshToken })
          });

          if (refreshRes.ok) {
            const json = await refreshRes.json().catch(() => null);
            const newTokens = json?.data;
            if (newTokens?.access_token && newTokens?.refresh_token) {
              const res = NextResponse.next();
              const base = {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax' as const,
                path: '/'
              };
              res.cookies.set(ADMIN_ACCESS_TOKEN_COOKIE, newTokens.access_token, {
                ...base,
                maxAge: 3600
              });
              res.cookies.set(ADMIN_REFRESH_TOKEN_COOKIE, newTokens.refresh_token, {
                ...base,
                maxAge: 30 * 24 * 60 * 60
              });
              return res;
            }
          }
        } catch {
          // fall through to redirect
        }
      }

      const adminLoginUrl = new URL('/admin/login', req.url);
      const res = NextResponse.redirect(adminLoginUrl);
      res.cookies.set(ADMIN_ACCESS_TOKEN_COOKIE, '', { path: '/', maxAge: 0 });
      res.cookies.set(ADMIN_REFRESH_TOKEN_COOKIE, '', { path: '/', maxAge: 0 });
      return res;
    }
  }

  // 2. Protect dashboard routes
  if (pathname.startsWith('/dashboard')) {
    const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
    const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

    if (!accessToken) {
      if (refreshToken) {
        // Attempt silent server-side token recovery via Go backend
        try {
          const authBase =
            (SERVICE_CONFIGS.AUTH.baseUrl || 'http://localhost:8080') +
            (SERVICE_CONFIGS.AUTH.prefix || '/api/v1/auth');
          const refreshRes = await fetch(`${authBase}/token/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: refreshToken })
          });

          if (refreshRes.ok) {
            const json = await refreshRes.json().catch(() => null);
            const newTokens = json?.data;
            if (newTokens?.access_token && newTokens?.refresh_token) {
              const res = NextResponse.next();
              const base = {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax' as const,
                path: '/'
              };
              res.cookies.set(ACCESS_TOKEN_COOKIE, newTokens.access_token, {
                ...base,
                maxAge: 3600
              });
              res.cookies.set(REFRESH_TOKEN_COOKIE, newTokens.refresh_token, {
                ...base,
                maxAge: 30 * 24 * 60 * 60
              });
              return res;
            }
          }
        } catch {
          // Fall through to redirect
        }
      }

      const signInUrl = new URL('/auth/sign-in', req.url);
      signInUrl.searchParams.set('redirect_url', pathname);
      const res = NextResponse.redirect(signInUrl);
      res.cookies.set(ACCESS_TOKEN_COOKIE, '', { path: '/', maxAge: 0 });
      res.cookies.set(REFRESH_TOKEN_COOKIE, '', { path: '/', maxAge: 0 });
      return res;
    }
  }

  // 2. Redirect authenticated users away from /auth routes to dashboard
  if (pathname.startsWith('/auth')) {
    const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
    const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
    if (accessToken || refreshToken) {
      return NextResponse.redirect(new URL('/dashboard/overview', req.url));
    }
  }

  // 3. Redirect root to /dashboard/overview or /auth/sign-in
  if (pathname === '/') {
    const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
    const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
    const dest = accessToken || refreshToken ? '/dashboard/overview' : '/auth/sign-in';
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
