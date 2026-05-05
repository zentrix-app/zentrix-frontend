'use client';

import { useClerk } from '@clerk/nextjs';
import { useEffect } from 'react';

export default function SSOCallbackPage() {
  const { handleRedirectCallback } = useClerk();

  useEffect(() => {
    handleRedirectCallback({});
  }, [handleRedirectCallback]);

  return null;
}
