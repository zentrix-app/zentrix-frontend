'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { sanitizeRedirectUrl } from '@/lib/auth/redirect';
import { DEFAULT_AUTH_REDIRECT } from '@/config/routes';
import { getStoredReferralCode, saveReferralCode } from './services/sso.service';

export function useAuthRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawRedirect = searchParams?.get('redirect_url');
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
    const fromUrl = searchParams?.get('ref') || searchParams?.get('referral');
    return fromUrl ? fromUrl.toUpperCase() : getStoredReferralCode();
  });

  useEffect(() => {
    const fromUrl = searchParams?.get('ref') || searchParams?.get('referral');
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
