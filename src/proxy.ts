import { NextResponse, NextRequest } from 'next/server';
import { COOKIE_NAME, defaultLocale, locales, Locale } from '@/i18n/config';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import {
  AUTH_COOKIES,
  AUTH_EXPIRY,
  isValidToken,
  decodeTokenClaims,
  tierFromClaims
} from '@/lib/auth';
import { ROUTES } from '@/config/routes';

export const ACCESS_TOKEN_COOKIE = AUTH_COOKIES.ACCESS_TOKEN;
export const REFRESH_TOKEN_COOKIE = AUTH_COOKIES.REFRESH_TOKEN;

const PROTECTED_API_PREFIXES = [
  '/api/wallet',
  '/api/payout',
  '/api/broker',
  '/api/analytics',
  '/api/stream'
] as const;

async function attemptSilentTokenRefresh(
  refreshToken: string
): Promise<{ access_token: string; refresh_token: string } | null> {
  try {
    const authBase = SERVICE_CONFIGS.AUTH.baseUrl + (SERVICE_CONFIGS.AUTH.prefix || '/api/v1/auth');
    const refreshRes = await fetch(`${authBase}/token/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken })
    });

    if (refreshRes.ok) {
      const json = await refreshRes.json().catch(() => null);
      const newTokens = json?.data;
      if (newTokens?.access_token && newTokens?.refresh_token) {
        return newTokens;
      }
    }
  } catch {
    // Silent token refresh fallback
  }
  return null;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const authHeader = req.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
  const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value || bearerToken;
  const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  const isAccessValid = isValidToken(accessToken);

  // 1. Protect private BFF API endpoints against unauthenticated access
  if (PROTECTED_API_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    const isDevAutoAuth =
      process.env.NODE_ENV !== 'production' && process.env.ENABLE_DEV_AUTO_AUTH === 'true';

    if (!isAccessValid && !isDevAutoAuth) {
      if (refreshToken) {
        const newTokens = await attemptSilentTokenRefresh(refreshToken);
        if (newTokens) {
          const res = NextResponse.next();
          const base = {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax' as const,
            path: '/'
          };
          res.cookies.set(ACCESS_TOKEN_COOKIE, newTokens.access_token, {
            ...base,
            maxAge: AUTH_EXPIRY.ACCESS_TOKEN_MAX_AGE
          });
          res.cookies.set(REFRESH_TOKEN_COOKIE, newTokens.refresh_token, {
            ...base,
            maxAge: AUTH_EXPIRY.REFRESH_TOKEN_MAX_AGE
          });
          return res;
        }
      }

      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Unauthorized access to protected gateway API',
            code: 'UNAUTHORIZED'
          }
        },
        { status: 401 }
      );
    }
  }

  // 2. Protect dashboard routes
  if (pathname.startsWith(ROUTES.DASHBOARD.ROOT)) {
    if (!isAccessValid) {
      if (refreshToken) {
        // Attempt silent server-side token recovery via Go backend
        const newTokens = await attemptSilentTokenRefresh(refreshToken);
        if (newTokens) {
          const res = NextResponse.next();
          const base = {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax' as const,
            path: '/'
          };
          res.cookies.set(ACCESS_TOKEN_COOKIE, newTokens.access_token, {
            ...base,
            maxAge: AUTH_EXPIRY.ACCESS_TOKEN_MAX_AGE
          });
          res.cookies.set(REFRESH_TOKEN_COOKIE, newTokens.refresh_token, {
            ...base,
            maxAge: AUTH_EXPIRY.REFRESH_TOKEN_MAX_AGE
          });
          return res;
        }
      }

      const signInUrl = new URL(ROUTES.AUTH.SIGN_IN, req.url);
      signInUrl.searchParams.set('redirect_url', pathname);
      const res = NextResponse.redirect(signInUrl);
      res.cookies.set(ACCESS_TOKEN_COOKIE, '', { path: '/', maxAge: 0 });
      res.cookies.set(REFRESH_TOKEN_COOKIE, '', { path: '/', maxAge: 0 });
      return res;
    }

    // Role-based route guard: F2 traders cannot access the affiliate network / tree page
    const claims = decodeTokenClaims(accessToken);
    const tier = tierFromClaims(claims);
    if (pathname.startsWith(ROUTES.DASHBOARD.NETWORK) && tier === 'F2') {
      return NextResponse.redirect(new URL(ROUTES.DASHBOARD.OVERVIEW, req.url));
    }
  }

  // 2. Redirect authenticated users away from /auth routes to dashboard
  if (pathname.startsWith(ROUTES.AUTH.ROOT)) {
    if (isAccessValid) {
      return NextResponse.redirect(new URL(ROUTES.DASHBOARD.OVERVIEW, req.url));
    }
    if (refreshToken) {
      const newTokens = await attemptSilentTokenRefresh(refreshToken);
      if (newTokens) {
        const res = NextResponse.redirect(new URL(ROUTES.DASHBOARD.OVERVIEW, req.url));
        const base = {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax' as const,
          path: '/'
        };
        res.cookies.set(ACCESS_TOKEN_COOKIE, newTokens.access_token, {
          ...base,
          maxAge: AUTH_EXPIRY.ACCESS_TOKEN_MAX_AGE
        });
        res.cookies.set(REFRESH_TOKEN_COOKIE, newTokens.refresh_token, {
          ...base,
          maxAge: AUTH_EXPIRY.REFRESH_TOKEN_MAX_AGE
        });
        return res;
      }
    }
  }

  // 3. Redirect root to /dashboard/overview or /auth/sign-in
  if (pathname === ROUTES.HOME) {
    if (isAccessValid) {
      return NextResponse.redirect(new URL(ROUTES.DASHBOARD.OVERVIEW, req.url));
    }
    if (refreshToken) {
      const newTokens = await attemptSilentTokenRefresh(refreshToken);
      if (newTokens) {
        const res = NextResponse.redirect(new URL(ROUTES.DASHBOARD.OVERVIEW, req.url));
        const base = {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax' as const,
          path: '/'
        };
        res.cookies.set(ACCESS_TOKEN_COOKIE, newTokens.access_token, {
          ...base,
          maxAge: AUTH_EXPIRY.ACCESS_TOKEN_MAX_AGE
        });
        res.cookies.set(REFRESH_TOKEN_COOKIE, newTokens.refresh_token, {
          ...base,
          maxAge: AUTH_EXPIRY.REFRESH_TOKEN_MAX_AGE
        });
        return res;
      }
    }
    return NextResponse.redirect(new URL(ROUTES.AUTH.SIGN_IN, req.url));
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
