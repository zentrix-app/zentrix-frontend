import { NextResponse, NextRequest } from 'next/server';
import { rejectForeignRequest } from '@/lib/gateway/request-guard';
import { COOKIE_NAME, defaultLocale, isLocale } from '@/i18n/config';
import { isValidToken, decodeTokenClaims, tierFromClaims, UserTier } from '@/lib/auth';
import { isSignedOut } from '@/lib/proxy/session-state';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  RefreshStatus,
  applyRefreshedTokens,
  refreshTokens,
  withRefreshedCookies,
  type RefreshedTokens
} from '@/lib/proxy/token-refresh';
import { DEFAULT_AUTH_REDIRECT, getDefaultDashboardRoute, ROUTES } from '@/config/routes';
import { SSO_CALLBACK_PATH } from '@/features/auth/constants';

export { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE };

const API_PREFIX = '/api/';
// Marks one retry after a refused refresh; another server may have just rotated the token
const REFRESH_RETRY_COOKIE = 'zentrix_refresh_retry';
const REFRESH_RETRY_MAX_AGE = 10;

const PROTECTED_API_PREFIXES = [
  '/api/wallet',
  '/api/payout',
  '/api/analytics',
  '/api/notifications',
  '/api/ai',
  '/api/kyc',
  '/api/support',
  '/api/feedback'
] as const;

const BEARER_PREFIX = 'Bearer ';
const HTTP_UNAUTHORIZED = 401;

/** Silent refresh; resolves to a response with rotated cookies, or null if recovery failed. */
async function recoverSession(
  refreshToken: string | undefined,
  createResponse: (tokens: RefreshedTokens) => NextResponse
): Promise<NextResponse | null> {
  if (!refreshToken) return null;
  const result = await refreshTokens(refreshToken);
  return result.status === RefreshStatus.OK
    ? applyRefreshedTokens(createResponse(result.tokens), result.tokens)
    : null;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith(API_PREFIX)) {
    // Checked before a refresh, so a foreign site cannot even rotate the session
    const refused = rejectForeignRequest(req);
    if (refused) return refused;
  }
  const authHeader = req.headers.get('authorization');
  const bearerToken = authHeader?.startsWith(BEARER_PREFIX)
    ? authHeader.slice(BEARER_PREFIX.length)
    : undefined;
  const refreshCookie = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  // Cookies of an ended session can still arrive when a slow response set them after the sign-out
  const ended = isSignedOut(refreshCookie);
  const accessToken = ended
    ? undefined
    : req.cookies.get(ACCESS_TOKEN_COOKIE)?.value || bearerToken;
  const refreshToken = ended ? undefined : refreshCookie;

  const isAccessValid = isValidToken(accessToken);
  const continueWith = (tokens: RefreshedTokens) =>
    NextResponse.next({ request: { headers: withRefreshedCookies(req, tokens) } });
  const redirectTo = (path: string) => () => NextResponse.redirect(new URL(path, req.url));

  // 1. Protect private BFF API endpoints against unauthenticated access
  if (PROTECTED_API_PREFIXES.some((prefix) => pathname.startsWith(prefix)) && !isAccessValid) {
    const recovered = await recoverSession(refreshToken, continueWith);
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
      const recovered = await recoverSession(refreshToken, continueWith);
      if (recovered) return recovered;

      if (refreshToken && !req.cookies.has(REFRESH_RETRY_COOKIE)) {
        const retry = NextResponse.redirect(req.nextUrl);
        retry.cookies.set(REFRESH_RETRY_COOKIE, '1', {
          path: '/',
          httpOnly: true,
          sameSite: 'lax',
          maxAge: REFRESH_RETRY_MAX_AGE
        });
        return retry;
      }

      const signInUrl = new URL(ROUTES.AUTH.SIGN_IN, req.url);
      signInUrl.searchParams.set('redirect_url', pathname);
      const res = NextResponse.redirect(signInUrl);
      // Clearing the cookies here could erase a pair that a parallel response has just set
      return res;
    }

    // Role-based route guard: F2 traders cannot access the affiliate network / tree page
    const tier = tierFromClaims(decodeTokenClaims(accessToken));
    if (pathname.startsWith(ROUTES.DASHBOARD.NETWORK) && tier === UserTier.F2) {
      return redirectTo(ROUTES.DASHBOARD.TRADES)();
    }
  }

  // 3. Redirect authenticated users away from /auth routes to dashboard, except when the broker
  // returns a code: it may belong to another account
  if (pathname.startsWith(ROUTES.AUTH.ROOT) && pathname !== SSO_CALLBACK_PATH) {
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
