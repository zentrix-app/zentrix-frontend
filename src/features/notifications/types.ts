import type { NotificationStatus, NotificationAction } from '@/components/ui/notification-card';

/**
 * String-enum members plus their raw values, so persisted/JSON data and test fixtures
 * can use plain strings while code compares against the enum.
 */
export type EnumValue<E extends string> = E | `${E}`;

export enum NotificationKind {
  COMMISSION = 'commission',
  CLAWBACK = 'clawback',
  WITHDRAWAL = 'withdrawal',
  NETWORK = 'network',
  SYSTEM = 'system'
}
export { NotificationKind as NotificationKindEnum };

export enum KafkaNotificationTopic {
  BROKER_REBATE_EVENTS = 'broker.rebate-events',
  WITHDRAWALS_REQUESTED = 'withdrawals-requested',
  WITHDRAWALS_STATUS_UPDATED = 'withdrawals-status-updated',
  NOTIFICATION_EVENTS = 'notification-events'
}
export { KafkaNotificationTopic as KafkaNotificationTopicEnum };

export enum NotificationChannel {
  EMAIL = 'email',
  TELEGRAM = 'telegram',
  PUSH = 'push'
}
export { NotificationChannel as NotificationChannelEnum };

/** Delivery channels exposed in the preferences card (UI-only until the API exists). */
export enum PreferenceChannel {
  WEB = 'web',
  EMAIL = 'email',
  TELEGRAM = 'telegram'
}

export type KafkaNotificationPayload = {
  topic: EnumValue<KafkaNotificationTopic>;
  eventId: string;
  recipientId: string;
  title: string;
  message: string;
  channel?: EnumValue<NotificationChannel>;
  metadata?: Record<string, unknown>;
  timestamp?: string;
};

export interface InAppNotification {
  id: string;
  title: string;
  body: string;
  status: NotificationStatus;
  createdAt: string;
  kind?: EnumValue<NotificationKind>;
  href?: string;
  actions?: NotificationAction[];
}

export type Notification = InAppNotification;

export interface NotificationsResponse {
  notifications: InAppNotification[];
  total: number;
  unreadCount: number;
}
