'use client';

import { useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { sanitizeRedirectUrl } from '@/lib/auth/redirect';
import { ROUTES } from '@/config/routes';

export function useAuthRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawRedirect = searchParams?.get('redirect_url');
  const redirectTarget = sanitizeRedirectUrl(rawRedirect, ROUTES.DASHBOARD.OVERVIEW);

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
