import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { AUTH_REDIRECT_PARAMS } from '@/features/auth/constants';

interface SignUpPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Joining and signing in are the same SSO step; this route only keeps old links working. */
export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const returnTo = (await searchParams)[AUTH_REDIRECT_PARAMS.REDIRECT_URL];
  const query =
    typeof returnTo === 'string'
      ? `?${new URLSearchParams({ [AUTH_REDIRECT_PARAMS.REDIRECT_URL]: returnTo })}`
      : '';
  redirect(`${ROUTES.AUTH.SIGN_IN}${query}`);
}
