import { NextResponse, NextRequest } from 'next/server';
import { COOKIE_NAME, defaultLocale, isLocale } from '@/i18n/config';
import { isValidToken, decodeTokenClaims, tierFromClaims } from '@/lib/auth';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  applyRefreshedTokens,
  attemptSilentTokenRefresh
} from '@/lib/proxy/token-refresh';
import { DEFAULT_AUTH_REDIRECT, getDefaultDashboardRoute, ROUTES } from '@/config/routes';

export { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE };

const PROTECTED_API_PREFIXES = [
  '/api/wallet',
  '/api/payout',
  '/api/analytics',
  '/api/notifications',
  '/api/ai',
  '/api/feedback'
] as const;

const BEARER_PREFIX = 'Bearer ';
const HTTP_UNAUTHORIZED = 401;
const F2_TIER = 'F2';

/** Silent refresh; resolves to a response with rotated cookies, or null if recovery failed. */
async function recoverSession(
  refreshToken: string | undefined,
  createResponse: () => NextResponse
): Promise<NextResponse | null> {
  if (!refreshToken) return null;
  const newTokens = await attemptSilentTokenRefresh(refreshToken);
  return newTokens ? applyRefreshedTokens(createResponse(), newTokens) : null;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const authHeader = req.headers.get('authorization');
  const bearerToken = authHeader?.startsWith(BEARER_PREFIX)
    ? authHeader.slice(BEARER_PREFIX.length)
    : undefined;
  const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value || bearerToken;
  const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  const isAccessValid = isValidToken(accessToken);
  const redirectTo = (path: string) => () => NextResponse.redirect(new URL(path, req.url));

  // 1. Protect private BFF API endpoints against unauthenticated access
  if (PROTECTED_API_PREFIXES.some((prefix) => pathname.startsWith(prefix)) && !isAccessValid) {
    const recovered = await recoverSession(refreshToken, () => NextResponse.next());
    if (recovered) return recovered;

    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Unauthorized access to protected gateway API',
          code: 'UNAUTHORIZED'
        }
      },
      { status: HTTP_UNAUTHORIZED }
    );
  }

  // 2. Protect dashboard routes
  if (pathname.startsWith(ROUTES.DASHBOARD.ROOT)) {
    if (!isAccessValid) {
      const recovered = await recoverSession(refreshToken, () => NextResponse.next());
      if (recovered) return recovered;

      const signInUrl = new URL(ROUTES.AUTH.SIGN_IN, req.url);
      signInUrl.searchParams.set('redirect_url', pathname);
      const res = NextResponse.redirect(signInUrl);
      res.cookies.set(ACCESS_TOKEN_COOKIE, '', { path: '/', maxAge: 0 });
      res.cookies.set(REFRESH_TOKEN_COOKIE, '', { path: '/', maxAge: 0 });
      return res;
    }

    // Role-based route guard: F2 traders cannot access the affiliate network / tree page
    const tier = tierFromClaims(decodeTokenClaims(accessToken));
    if (pathname.startsWith(ROUTES.DASHBOARD.NETWORK) && tier === F2_TIER) {
      return redirectTo(ROUTES.DASHBOARD.TRADES)();
    }
  }

  // 3. Redirect authenticated users away from /auth routes to dashboard
  if (pathname.startsWith(ROUTES.AUTH.ROOT)) {
    if (isAccessValid) {
      const tier = tierFromClaims(decodeTokenClaims(accessToken));
      return redirectTo(getDefaultDashboardRoute(tier))();
    }
    const recovered = await recoverSession(refreshToken, redirectTo(DEFAULT_AUTH_REDIRECT));
    if (recovered) return recovered;
  }

  // 4. Redirect root to role default dashboard or /auth/sign-in
  if (pathname === ROUTES.HOME) {
    if (isAccessValid) {
      const tier = tierFromClaims(decodeTokenClaims(accessToken));
      return redirectTo(getDefaultDashboardRoute(tier))();
    }
    const recovered = await recoverSession(refreshToken, redirectTo(DEFAULT_AUTH_REDIRECT));
    return recovered ?? redirectTo(ROUTES.AUTH.SIGN_IN)();
  }

  // 5. Locale cookie resolution
  const currentCookie = req.cookies.get(COOKIE_NAME)?.value;

  if (!currentCookie || !isLocale(currentCookie)) {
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
