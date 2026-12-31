'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthContext } from '@/lib/auth/auth-context';
import { accessFromStatus, SessionAccess } from '@/lib/auth/session-access';
import type { UserTier } from '@/lib/auth/types';
import { ApiError } from '@/lib/services/api-error';
import { SessionBlocked } from './session-blocked';

const RECHECK_INTERVAL_MS = 30_000;

export function isRefusal(error: unknown): boolean {
  return error instanceof ApiError && accessFromStatus(error.statusCode) !== SessionAccess.ACTIVE;
}

interface SessionGateProps {
  // Role the server rendered the page for
  tier: UserTier;
  children: React.ReactNode;
}

/** Replaces the dashboard once auth-svc refuses the session, also while the page is open. */
export function SessionGate({ tier, children }: SessionGateProps) {
  const { access, user, refreshUser } = useAuthContext();
  const router = useRouter();
  const currentTier = user?.tier;
  const queryClient = useQueryClient();
  const lastCheckRef = React.useRef(0);

  // Runs once per change, so a role the server does not confirm cannot loop
  React.useEffect(() => {
    if (currentTier && currentTier !== tier) router.refresh();
  }, [currentTier, tier, router]);

  React.useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'error') return;
        // One endpoint may refuse for its own reasons, so /me decides
        if (!isRefusal(event.action.error)) return;
        if (Date.now() - lastCheckRef.current < RECHECK_INTERVAL_MS) return;
        lastCheckRef.current = Date.now();
        void refreshUser();
      }),
    [queryClient, refreshUser]
  );

  return access === SessionAccess.ACTIVE ? children : <SessionBlocked access={access} />;
}
