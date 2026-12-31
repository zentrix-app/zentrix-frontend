import { describe, expect, it, mock, beforeEach, afterEach } from 'bun:test';
import { notificationService } from '@/features/notifications/service';
import { useNotificationStore } from '@/features/notifications/store';
import { NotificationStatus, NotificationKind } from '@/features/notifications/types';

describe('Notification Service & Store Integration', () => {
  const origFetch = globalThis.fetch;
  let fetchCalls: { url: string; method: string }[] = [];

  beforeEach(() => {
    fetchCalls = [];
    globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
      const urlStr = url.toString();
      const method = init?.method || 'GET';
      fetchCalls.push({ url: urlStr, method });
      if (urlStr.includes('/api/notifications')) {
        if (method === 'PATCH' || method === 'POST') {
          return new Response(
            JSON.stringify({
              success: true,
              data: { status: 'READ' }
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              notifications: [
                {
                  id: '00000000-0000-0000-0000-000000000001',
                  title: 'Hoa hồng mới nhận được',
                  body: 'Bạn vừa nhận được $100.00',
                  status: 'unread',
                  createdAt: '2026-11-22T10:00:00.000Z',
                  kind: 'commission'
                }
              ],
              total: 1,
              unreadCount: 1
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return origFetch(url, init);
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('starts with an empty inbox and never seeds persona stand-in items', () => {
    const initial = useNotificationStore.getInitialState();
    expect(initial.notifications).toEqual([]);
  });

  it('propagates gateway errors instead of returning an empty fallback', async () => {
    globalThis.fetch = mock(
      async () =>
        new Response(
          JSON.stringify({
            success: false,
            error: { message: 'Authentication required', status: 401 }
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        )
    ) as unknown as typeof fetch;
    await expect(notificationService.getNotifications()).rejects.toThrow('Authentication required');
  });

  // The aggregator route (/api/notifications) produces this shape; see notifications-route.test.ts
  it('fetches notifications from BFF gateway', async () => {
    const res = await notificationService.getNotifications();
    expect(res.notifications).toBeDefined();
    expect(res.notifications.length).toBe(1);
    expect(res.notifications[0].title).toBe('Hoa hồng mới nhận được');
  });

  it('dispatches markAsRead to backend for valid UUIDs', async () => {
    const success = await notificationService.markAsRead('00000000-0000-0000-0000-000000000001');
    expect(success).toBe(true);
    const patchCall = fetchCalls.find((c) => c.method === 'PATCH');
    expect(patchCall).toBeDefined();
    expect(patchCall?.url).toContain('/00000000-0000-0000-0000-000000000001/read');
  });

  it('handles non-UUID notification ids gracefully without network call', async () => {
    const success = await notificationService.markAsRead('wd-12345');
    expect(success).toBe(true);
    const patchCall = fetchCalls.find((c) => c.method === 'PATCH');
    expect(patchCall).toBeUndefined();
  });

  it('dispatches markAllAsRead to backend', async () => {
    const success = await notificationService.markAllAsRead();
    expect(success).toBe(true);
    const postCall = fetchCalls.find((c) => c.method === 'POST');
    expect(postCall).toBeDefined();
    expect(postCall?.url).toContain('/read-all');
  });

  it('synchronizes remote notifications and remembers read state', () => {
    const store = useNotificationStore.getState();

    store.syncWithRemote([], 'member-a');
    // Mark one as read
    store.markAsRead('test-n-1');
    expect(useNotificationStore.getState().readIdsByOwner['member-a']).toEqual(['test-n-1']);

    // Sync remote data which comes back as 'unread'
    const remote = [
      {
        id: 'test-n-1',
        title: 'Hoa hồng mới nhận được',
        body: 'Bạn vừa nhận được $100.00',
        status: NotificationStatus.UNREAD,
        createdAt: '2026-11-22T10:00:00.000Z',
        kind: NotificationKind.COMMISSION
      },
      {
        id: 'test-n-2',
        title: 'Yêu cầu rút tiền thành công',
        body: 'Số tiền: 50.00 USD',
        status: NotificationStatus.UNREAD,
        createdAt: '2026-11-22T10:05:00.000Z',
        kind: NotificationKind.WITHDRAWAL
      }
    ];
    store.syncWithRemote(remote, 'member-a');

    const updated = useNotificationStore.getState().notifications;
    const test1 = updated.find((n) => n.id === 'test-n-1');
    const test2 = updated.find((n) => n.id === 'test-n-2');

    // test-n-1 must remain read because user marked it as read
    expect(test1?.status).toBe(NotificationStatus.READ);
    // test-n-2 remains unread
    expect(test2?.status).toBe(NotificationStatus.UNREAD);
    expect(useNotificationStore.getState().unreadCount()).toBe(1);

    // Another member on the same browser has read nothing
    store.syncWithRemote(remote, 'member-b');
    expect(useNotificationStore.getState().unreadCount()).toBe(2);
    store.markAllAsRead();
    store.syncWithRemote(remote, 'member-a');
    expect(useNotificationStore.getState().unreadCount()).toBe(1);
  });
});
