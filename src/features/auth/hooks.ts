'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAppAuth } from '@/lib/auth';
import { sanitizeRedirectUrl } from '@/lib/auth/redirect';
import { requestLogout } from '@/lib/services/refresh';
import { DEFAULT_TENANT_CONFIG } from '@/config/current-tenant';
import { DEFAULT_AUTH_REDIRECT } from '@/config/routes';
import { useTenant } from '@/hooks/use-current-tenant';
import { AUTH_REDIRECT_PARAMS } from './constants';
import { ssoReasonOf, type SsoErrorReason } from './sso-error';
import { startSSOLogin } from './sso-flow';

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

/** Null when the tenant names no exchange of its own, so labels never offer to "sign in with Zentrix". */
export function useExchangeName(): string | null {
  const { exchange } = useTenant();
  return exchange.name === DEFAULT_TENANT_CONFIG.exchange.name ? null : exchange.name;
}

export function useSsoLogin() {
  const { isAuthenticated } = useAppAuth();
  const { redirectTarget, redirectToTarget } = useAuthRedirect();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [errorReason, setErrorReason] = useState<SsoErrorReason | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      redirectToTarget();
    }
  }, [isAuthenticated, redirectToTarget]);

  // "Back" from the exchange can restore this page as it was left, with the button still busy
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setIsRedirecting(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const startLogin = async () => {
    if (isRedirecting) return;
    setIsRedirecting(true);
    setErrorReason(null);
    try {
      await startSSOLogin(redirectTarget);
    } catch (err) {
      setIsRedirecting(false);
      setErrorReason(ssoReasonOf(err));
      void requestLogout().catch(() => null);
    }
  };

  return { isRedirecting, errorReason, startLogin };
}
