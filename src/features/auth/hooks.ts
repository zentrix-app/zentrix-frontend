'use client';

import { useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { sanitizeRedirectUrl } from '@/lib/auth/redirect';
import { DEFAULT_AUTH_REDIRECT } from '@/config/routes';
import { AUTH_REDIRECT_PARAMS } from './constants';

export function useAuthRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawRedirect = searchParams?.get(AUTH_REDIRECT_PARAMS.REDIRECT_URL);
  const redirectTarget = sanitizeRedirectUrl(rawRedirect, DEFAULT_AUTH_REDIRECT);

  const redirectToTarget = useCallback(
    (customTarget?: string) => {
      const destination = customTarget
        ? sanitizeRedirectUrl(customTarget, redirectTarget)
        : redirectTarget;
      router.push(destination);
      router.refresh();
    },
    [router, redirectTarget]
  );

  return {
    redirectTarget,
    redirectToTarget
  };
}
