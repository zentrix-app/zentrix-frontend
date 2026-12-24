'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthContext } from '@/lib/auth/auth-context';
import { accessFromStatus, SessionAccess } from '@/lib/auth/session-access';
import { ApiError } from '@/lib/services/api-error';
import { SessionBlocked } from './session-blocked';

const RECHECK_INTERVAL_MS = 30_000;

export function isRefusal(error: unknown): boolean {
  return error instanceof ApiError && accessFromStatus(error.statusCode) !== SessionAccess.ACTIVE;
}

/** Replaces the dashboard once auth-svc refuses the session, also while the page is open. */
export function SessionGate({ children }: { children: React.ReactNode }) {
  const { access, refreshUser } = useAuthContext();
  const queryClient = useQueryClient();
  const lastCheckRef = React.useRef(0);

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
