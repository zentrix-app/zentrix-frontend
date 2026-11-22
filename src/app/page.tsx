import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { AUTH_COOKIES, isValidToken } from '@/lib/auth';

export default async function Page() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIES.ACCESS_TOKEN)?.value;
  const refreshToken = cookieStore.get(AUTH_COOKIES.REFRESH_TOKEN)?.value;

  const hasAuth = isValidToken(accessToken) || Boolean(refreshToken);

  redirect(hasAuth ? ROUTES.DASHBOARD.OVERVIEW : ROUTES.AUTH.SIGN_IN);
}
