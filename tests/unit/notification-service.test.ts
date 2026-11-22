import { describe, expect, it, mock, beforeEach, afterEach } from 'bun:test';
import { notificationService } from '@/features/notifications/service';
import { useNotificationStore } from '@/features/notifications/store';

describe('Notification Service & Store Integration', () => {
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    (globalThis as any).fetch = mock(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes('/api/notifications')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              notifications: [
                {
                  id: 'test-n-1',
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
      return origFetch(url);
    });
  });

  afterEach(() => {
    (globalThis as any).fetch = origFetch;
  });

  it('fetches notifications from BFF gateway', async () => {
    const res = await notificationService.getNotifications();
    expect(res.notifications).toBeDefined();
    expect(res.notifications.length).toBe(1);
    expect(res.notifications[0].title).toBe('Hoa hồng mới nhận được');
  });

  it('synchronizes remote notifications and remembers read state', () => {
    const store = useNotificationStore.getState();

    // Mark one as read
    store.markAsRead('test-n-1');
    expect(useNotificationStore.getState().readIds).toContain('test-n-1');

    // Sync remote data which comes back as 'unread'
    store.syncWithRemote([
      {
        id: 'test-n-1',
        title: 'Hoa hồng mới nhận được',
        body: 'Bạn vừa nhận được $100.00',
        status: 'unread',
        createdAt: '2026-11-22T10:00:00.000Z',
        kind: 'commission'
      },
      {
        id: 'test-n-2',
        title: 'Yêu cầu rút tiền thành công',
        body: 'Số tiền: 50.00 USD',
        status: 'unread',
        createdAt: '2026-11-22T10:05:00.000Z',
        kind: 'withdrawal'
      }
    ]);

    const updated = useNotificationStore.getState().notifications;
    const test1 = updated.find((n) => n.id === 'test-n-1');
    const test2 = updated.find((n) => n.id === 'test-n-2');

    // test-n-1 must remain read because user marked it as read
    expect(test1?.status).toBe('read');
    // test-n-2 remains unread
    expect(test2?.status).toBe('unread');
    expect(useNotificationStore.getState().unreadCount()).toBe(1);
  });
});
