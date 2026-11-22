import type { NotificationStatus, NotificationAction } from '@/components/ui/notification-card';

export enum NotificationKindEnum {
  COMMISSION = 'commission',
  CLAWBACK = 'clawback',
  WITHDRAWAL = 'withdrawal',
  NETWORK = 'network',
  SYSTEM = 'system'
}
export type NotificationKind =
  | NotificationKindEnum
  | 'commission'
  | 'clawback'
  | 'withdrawal'
  | 'network'
  | 'system';
export const NotificationKind = NotificationKindEnum;

export enum KafkaNotificationTopicEnum {
  BROKER_REBATE_EVENTS = 'broker.rebate-events',
  WITHDRAWALS_REQUESTED = 'withdrawals-requested',
  WITHDRAWALS_STATUS_UPDATED = 'withdrawals-status-updated',
  NOTIFICATION_EVENTS = 'notification-events'
}
export type KafkaNotificationTopic =
  | KafkaNotificationTopicEnum
  | 'broker.rebate-events'
  | 'withdrawals-requested'
  | 'withdrawals-status-updated'
  | 'notification-events';
export const KafkaNotificationTopic = KafkaNotificationTopicEnum;

export enum NotificationChannelEnum {
  EMAIL = 'email',
  TELEGRAM = 'telegram',
  PUSH = 'push'
}
export type NotificationChannel = NotificationChannelEnum | 'email' | 'telegram' | 'push';
export const NotificationChannel = NotificationChannelEnum;

export type KafkaNotificationPayload = {
  topic: KafkaNotificationTopic;
  eventId: string;
  recipientId: string;
  title: string;
  message: string;
  channel?: NotificationChannel;
  metadata?: Record<string, unknown>;
  timestamp?: string;
};

export interface InAppNotification {
  id: string;
  title: string;
  body: string;
  status: NotificationStatus;
  createdAt: string;
  kind?: NotificationKind;
  href?: string;
  actions?: NotificationAction[];
}

export type Notification = InAppNotification;

export interface NotificationsResponse {
  notifications: InAppNotification[];
  total: number;
  unreadCount: number;
}
