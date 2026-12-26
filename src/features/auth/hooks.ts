'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams, type ReadonlyURLSearchParams } from 'next/navigation';
import { sanitizeRedirectUrl } from '@/lib/auth/redirect';
import { DEFAULT_AUTH_REDIRECT } from '@/config/routes';
import { AUTH_REDIRECT_PARAMS } from './constants';
import { getStoredReferralCode, saveReferralCode } from './referral-storage';

const referralFromUrl = (params: ReadonlyURLSearchParams | null): string | null =>
  params?.get(AUTH_REDIRECT_PARAMS.REF) || params?.get(AUTH_REDIRECT_PARAMS.REFERRAL) || null;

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

export function useReferralCapture() {
  const searchParams = useSearchParams();
  const [referralCode, setReferralCode] = useState<string | null>(() => {
    const fromUrl = referralFromUrl(searchParams);
    return fromUrl ? fromUrl.toUpperCase() : getStoredReferralCode();
  });

  useEffect(() => {
    const fromUrl = referralFromUrl(searchParams);
    if (fromUrl) {
      saveReferralCode(fromUrl);
      setReferralCode(fromUrl.toUpperCase());
    } else {
      const stored = getStoredReferralCode();
      if (stored) {
        setReferralCode(stored);
      }
    }
  }, [searchParams]);

  return referralCode;
}
