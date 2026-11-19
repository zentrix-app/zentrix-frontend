'use client';

import { useState, useCallback, useEffect } from 'react';
import { useAppAuth } from '@/lib/auth';
import { useAuthRedirect } from './use-auth-redirect';

export function useLoginForm() {
  const { login, isAuthenticated } = useAppAuth();
  const { redirectTarget, redirectToTarget } = useAuthRedirect();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // If already authenticated when visiting /auth/sign-in, navigate to destination
  useEffect(() => {
    if (isAuthenticated) {
      redirectToTarget();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!email || !password || loading) return;

      setLoading(true);
      try {
        await login({ email, password });
      } finally {
        setLoading(false);
      }
    },
    [email, password, loading, login]
  );

  return {
    email,
    setEmail,
    password,
    setPassword,
    loading,
    handleSubmit,
    redirectTarget
  };
}
