'use client';

import * as React from 'react';
import { ROUTES } from '@/config/routes';
import { useAppUser } from '@/lib/auth';

// Per user: another account signed in on this tab must not get these filters
const storageKey = (userId: string): string => `zentrix:trades-ledger:${userId}`;

const subscribe = () => () => {};

/** Keeps the ledger's filters and page for this tab, so a ticket can lead back to them. */
export function useRememberLedger(href: string): void {
  const { user } = useAppUser();
  const userId = user?.id;

  React.useEffect(() => {
    if (userId) sessionStorage.setItem(storageKey(userId), href);
  }, [userId, href]);
}

/** The ledger as last seen in this tab, or without filters when it was not opened. */
export function useLedgerReturnHref(): string {
  const { user } = useAppUser();
  const userId = user?.id;
  const href = React.useSyncExternalStore(
    subscribe,
    () => (userId ? sessionStorage.getItem(storageKey(userId)) : null),
    () => null
  );
  return href ?? ROUTES.DASHBOARD.TRADES;
}
