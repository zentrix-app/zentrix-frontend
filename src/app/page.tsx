import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { AUTH_COOKIES } from '@/lib/auth';

export default async function Page() {
  const cookieStore = await cookies();
  const hasAuth =
    Boolean(cookieStore.get(AUTH_COOKIES.ACCESS_TOKEN)?.value) ||
    Boolean(cookieStore.get(AUTH_COOKIES.REFRESH_TOKEN)?.value);

  redirect(hasAuth ? ROUTES.DASHBOARD.OVERVIEW : ROUTES.AUTH.SIGN_IN);
}
