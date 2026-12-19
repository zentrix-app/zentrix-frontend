import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getDefaultDashboardRoute, ROUTES } from '@/config/routes';
import { AUTH_COOKIES, decodeTokenClaims, isValidToken, tierFromClaims } from '@/lib/auth';

export default async function Page() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIES.ACCESS_TOKEN)?.value;
  const refreshToken = cookieStore.get(AUTH_COOKIES.REFRESH_TOKEN)?.value;

  const hasValidAccess = isValidToken(accessToken);
  const hasAuth = hasValidAccess || Boolean(refreshToken);

  if (!hasAuth) {
    redirect(ROUTES.AUTH.SIGN_IN);
  }

  const tier = hasValidAccess ? tierFromClaims(decodeTokenClaims(accessToken)) : undefined;
  redirect(getDefaultDashboardRoute(tier));
}
