import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { ROUTES } from '@/config/routes';
import { notificationService } from '@/features/notifications/service';
import {
  NotificationActionStyle,
  NotificationActionType,
  NotificationStatus,
  KafkaNotificationTopic,
  NotificationKind,
  type KafkaNotificationPayload,
  type NotificationsResponse
} from '@/features/notifications/types';
import { mapKafkaEventToNotification } from '@/features/notifications/store';

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });

const EMPTY = { notifications: [], total: 0, unreadCount: 0 };

describe('notificationService.getNotifications characterization', () => {
  const origFetch = globalThis.fetch;
  const respondWith = (res: () => Response): void => {
    globalThis.fetch = mock(async () => res()) as unknown as typeof fetch;
  };

  beforeEach(() => {
    globalThis.fetch = origFetch;
  });
  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('returns the gateway payload unchanged for a well-formed response', async () => {
    const payload: NotificationsResponse = {
      notifications: [
        {
          id: 'n-1',
          title: 'Rebate',
          body: 'You received $10',
          status: NotificationStatus.UNREAD,
          createdAt: '2026-11-22T10:00:00.000Z',
          kind: NotificationKind.COMMISSION,
          href: ROUTES.DASHBOARD.TRADES
        },
        {
          id: 'wd-2',
          title: 'Withdrawal',
          body: 'Pending',
          status: NotificationStatus.READ,
          createdAt: '2026-11-21T10:00:00.000Z',
          kind: NotificationKind.WITHDRAWAL,
          actions: [
            {
              id: 'view',
              label: 'View',
              type: NotificationActionType.REDIRECT,
              style: NotificationActionStyle.PRIMARY
            }
          ]
        }
      ],
      total: 2,
      unreadCount: 1
    };
    respondWith(() => json({ success: true, data: payload }));

    expect(await notificationService.getNotifications()).toEqual(payload);
  });

  it('falls back to the empty response for malformed bodies but propagates failed requests', async () => {
    respondWith(() => json({ success: true, data: { notifications: 'nope' } }));
    expect(await notificationService.getNotifications()).toEqual(EMPTY);

    respondWith(() => json({ success: true, data: [] }));
    expect(await notificationService.getNotifications()).toEqual(EMPTY);

    respondWith(() => json({ message: 'down' }, 503));
    await expect(notificationService.getNotifications()).rejects.toThrow();
  });

  it('reports failure for markAsRead / markAllAsRead when the backend rejects', async () => {
    respondWith(() => json({ message: 'down' }, 500));

    expect(await notificationService.markAsRead('00000000-0000-0000-0000-000000000001')).toBe(
      false
    );
    expect(await notificationService.markAllAsRead()).toBe(false);
  });
});

describe('mapKafkaEventToNotification characterization', () => {
  const base = { eventId: 'evt-1', recipientId: 'usr-1', message: 'msg' };

  it('maps rebate events to a commission notification linking to trades', () => {
    const n = mapKafkaEventToNotification({
      ...base,
      topic: KafkaNotificationTopic.BROKER_REBATE_EVENTS,
      title: '',
      timestamp: '2026-11-07T12:00:00Z'
    });

    expect(n).toEqual({
      id: 'evt-1',
      title: 'Hoa hồng mới nhận được',
      body: 'msg',
      createdAt: '2026-11-07T12:00:00Z',
      kind: NotificationKind.COMMISSION,
      href: ROUTES.DASHBOARD.TRADES,
      actions: [
        {
          id: 'view-exchange',
          label: 'Xem hoa hồng',
          type: NotificationActionType.REDIRECT,
          style: NotificationActionStyle.PRIMARY
        }
      ]
    });
  });

  it('maps withdrawal topics to wallet links with the right action styles', () => {
    const requested = mapKafkaEventToNotification({
      ...base,
      topic: KafkaNotificationTopic.WITHDRAWALS_REQUESTED,
      title: ''
    });
    expect(requested.kind).toBe(NotificationKind.WITHDRAWAL);
    expect(requested.href).toBe(ROUTES.DASHBOARD.WALLET);
    expect(requested.title).toBe('Yêu cầu rút tiền đang chờ xử lý');
    expect(requested.actions).toEqual([
      {
        id: 'view-settings',
        label: 'Xem lịch sử rút',
        type: NotificationActionType.REDIRECT,
        style: NotificationActionStyle.DEFAULT
      }
    ]);

    const pending = mapKafkaEventToNotification({
      ...base,
      topic: KafkaNotificationTopic.WITHDRAWALS_STATUS_UPDATED,
      title: '',
      metadata: { status: 'PENDING' }
    });
    expect(pending.title).toBe('Cập nhật trạng thái rút tiền');
    expect(pending.actions?.[0]).toEqual({
      id: 'view-settings',
      label: 'Kiểm tra TxHash',
      type: NotificationActionType.REDIRECT,
      style: NotificationActionStyle.PRIMARY
    });
  });

  it('uses the system handler for other topics and defaults id/createdAt', () => {
    const before = Date.now();
    const n = mapKafkaEventToNotification({
      topic: KafkaNotificationTopic.NOTIFICATION_EVENTS,
      eventId: '',
      recipientId: 'usr-1',
      title: '',
      message: 'hello'
    } satisfies KafkaNotificationPayload);

    expect(n.kind).toBe(NotificationKind.SYSTEM);
    expect(n.title).toBe('Thông báo hệ thống');
    expect(n.body).toBe('hello');
    expect(n.actions).toBeUndefined();
    expect(n.href).toBeUndefined();
    expect(n.id.startsWith('kafka-')).toBe(true);
    expect(Number(n.id.slice('kafka-'.length))).toBeGreaterThanOrEqual(before);
    expect(Date.parse(n.createdAt)).toBeGreaterThanOrEqual(before - 1000);
  });
});
