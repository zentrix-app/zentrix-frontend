import { describe, expect, it } from 'bun:test';
import {
  mapKafkaEventToNotification,
  useNotificationStore,
  KafkaNotificationPayload
} from '@/features/notifications/store';
import {
  NotificationStatus,
  NotificationChannel,
  KafkaNotificationTopic
} from '@/features/notifications/types';

describe('Kafka Notification Choreography Mappings', () => {
  it('maps broker.rebate-events to rebate notification with redirect action', () => {
    const event: KafkaNotificationPayload = {
      topic: KafkaNotificationTopic.BROKER_REBATE_EVENTS,
      eventId: 'evt-rebate-001',
      recipientId: 'usr-001',
      title: 'Hoa hồng giao dịch mới',
      message: 'Bạn vừa nhận được $150.00 hoa hồng từ F1-X',
      timestamp: '2026-11-07T12:00:00Z'
    };

    const notification = mapKafkaEventToNotification(event);
    expect(notification.id).toBe('evt-rebate-001');
    expect(notification.title).toBe('Hoa hồng giao dịch mới');
    expect(notification.body).toBe('Bạn vừa nhận được $150.00 hoa hồng từ F1-X');
    expect(notification.actions).toBeDefined();
    expect(notification.actions?.[0].id).toBe('view-exchange');
  });

  it('maps withdrawals-requested to withdrawal notification', () => {
    const event: KafkaNotificationPayload = {
      topic: KafkaNotificationTopic.WITHDRAWALS_REQUESTED,
      eventId: 'evt-wd-001',
      recipientId: 'usr-001',
      title: 'Lệnh rút tiền mới',
      message: 'Lệnh rút $500.00 đang chờ phê duyệt',
      timestamp: '2026-11-07T12:05:00Z'
    };

    const notification = mapKafkaEventToNotification(event);
    expect(notification.id).toBe('evt-wd-001');
    expect(notification.actions?.[0].id).toBe('view-settings');
  });

  it('maps withdrawals-status-updated with CONFIRMED status', () => {
    const event: KafkaNotificationPayload = {
      topic: KafkaNotificationTopic.WITHDRAWALS_STATUS_UPDATED,
      eventId: 'evt-wd-confirmed',
      recipientId: 'usr-001',
      title: '',
      message: 'Giao dịch 0xabc... đã được xác nhận trên blockchain',
      metadata: { status: 'CONFIRMED' }
    };

    const notification = mapKafkaEventToNotification(event);
    expect(notification.title).toBe('Giải ngân thành công (On-Chain)');
    expect(notification.actions?.[0].id).toBe('view-settings');
  });

  it('receives Kafka event into Zustand store and increments unread count', () => {
    const initialUnread = useNotificationStore.getState().unreadCount();
    const event: KafkaNotificationPayload = {
      topic: KafkaNotificationTopic.NOTIFICATION_EVENTS,
      eventId: `test-event-${Date.now()}`,
      recipientId: 'usr-001',
      title: 'Hệ thống bảo trì',
      message: 'Hệ thống sẽ bảo trì định kỳ lúc 02:00 AM',
      channel: NotificationChannel.PUSH
    };

    useNotificationStore.getState().receiveKafkaEvent(event);
    const newUnread = useNotificationStore.getState().unreadCount();
    expect(newUnread).toBe(initialUnread + 1);

    const first = useNotificationStore.getState().notifications[0];
    expect(first.title).toBe('Hệ thống bảo trì');
    expect(first.status).toBe(NotificationStatus.UNREAD);
  });
});
