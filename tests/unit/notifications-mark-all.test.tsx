import React from 'react';
import { afterEach, beforeEach, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMarkAllAsReadMutation } from '@/features/notifications/queries';
import { useNotificationStore } from '@/features/notifications/store';
import { NotificationKind, NotificationStatus } from '@/features/notifications/types';

const originalFetch = globalThis.fetch;
const OWNER_ID = 'tu-1';
let requests = 0;

function respondWith(status: number): void {
  globalThis.fetch = mock(async () => {
    requests += 1;
    return new Response('{}', { status });
  }) as unknown as typeof fetch;
}

function markAll(): Promise<boolean> {
  let run: (() => Promise<boolean>) | undefined;
  function Capture() {
    run = useMarkAllAsReadMutation().mutateAsync;
    return null;
  }
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <Capture />
    </QueryClientProvider>
  );
  if (!run) throw new Error('Mutation was not captured');
  return run();
}

beforeEach(() => {
  requests = 0;
  useNotificationStore.setState({
    ownerId: OWNER_ID,
    readIdsByOwner: {},
    notifications: [
      {
        id: 'n1',
        title: 'T',
        body: 'B',
        createdAt: '2026-01-01T00:00:00Z',
        kind: NotificationKind.SYSTEM,
        status: NotificationStatus.UNREAD
      }
    ]
  });
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  useNotificationStore.setState({ ownerId: '', readIdsByOwner: {}, notifications: [] });
});

it('marks everything read with a single request', async () => {
  respondWith(200);
  expect(await markAll()).toBe(true);
  expect(requests).toBe(1);
  expect(useNotificationStore.getState().unreadCount()).toBe(0);
  expect(useNotificationStore.getState().readIdsByOwner).toEqual({ [OWNER_ID]: ['n1'] });
});

it('keeps the notices unread when the server refuses, so it can be tried again', async () => {
  respondWith(503);
  expect(await markAll()).toBe(false);
  expect(useNotificationStore.getState().unreadCount()).toBe(1);
  expect(useNotificationStore.getState().readIdsByOwner).toEqual({});
});
