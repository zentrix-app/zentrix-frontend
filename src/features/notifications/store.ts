import { create } from 'zustand';
import type { NotificationStatus, NotificationAction } from '@/components/ui/notification-card';
import { ROUTES } from '@/config/routes';
import type { ViewPersona } from '@/lib/view-persona';
import { PERSONA_NOTIFICATIONS } from './mock';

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

export type Notification = {
  id: string;
  title: string;
  body: string;
  status: NotificationStatus;
  createdAt: string;
  kind?: NotificationKind;
  href?: string;
  actions?: NotificationAction[];
};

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

type TopicHandler = (
  event: KafkaNotificationPayload,
  baseId: string,
  createdAt: string
) => Omit<Notification, 'status'>;

const TOPIC_HANDLERS: Record<string, TopicHandler> = {
  [KafkaNotificationTopicEnum.BROKER_REBATE_EVENTS]: (event, baseId, createdAt) => ({
    id: baseId,
    title: event.title || 'Hoa hồng mới nhận được',
    body: event.message,
    createdAt,
    kind: NotificationKindEnum.COMMISSION,
    href: ROUTES.DASHBOARD.TRADES,
    actions: [
      {
        id: 'view-exchange',
        label: 'Xem hoa hồng',
        type: 'redirect',
        style: 'primary'
      }
    ]
  }),
  [KafkaNotificationTopicEnum.WITHDRAWALS_REQUESTED]: (event, baseId, createdAt) => ({
    id: baseId,
    title: event.title || 'Yêu cầu rút tiền đang chờ xử lý',
    body: event.message,
    createdAt,
    kind: NotificationKindEnum.WITHDRAWAL,
    href: ROUTES.DASHBOARD.WALLET,
    actions: [
      {
        id: 'view-settings',
        label: 'Xem lịch sử rút',
        type: 'redirect',
        style: 'default'
      }
    ]
  }),
  [KafkaNotificationTopicEnum.WITHDRAWALS_STATUS_UPDATED]: (event, baseId, createdAt) => {
    const isConfirmed = event.metadata?.status === 'CONFIRMED';
    return {
      id: baseId,
      title:
        event.title ||
        (isConfirmed ? 'Giải ngân thành công (On-Chain)' : 'Cập nhật trạng thái rút tiền'),
      body: event.message,
      createdAt,
      kind: NotificationKindEnum.WITHDRAWAL,
      href: ROUTES.DASHBOARD.WALLET,
      actions: [
        {
          id: 'view-settings',
          label: 'Kiểm tra TxHash',
          type: 'redirect',
          style: 'primary'
        }
      ]
    };
  }
};

const DEFAULT_TOPIC_HANDLER: TopicHandler = (event, baseId, createdAt) => ({
  id: baseId,
  title: event.title || 'Thông báo hệ thống',
  body: event.message,
  createdAt,
  kind: NotificationKindEnum.SYSTEM
});

export function mapKafkaEventToNotification(
  event: KafkaNotificationPayload
): Omit<Notification, 'status'> {
  const createdAt = event.timestamp || new Date().toISOString();
  const baseId = event.eventId || `kafka-${Date.now()}`;
  const handler = TOPIC_HANDLERS[event.topic] ?? DEFAULT_TOPIC_HANDLER;
  return handler(event, baseId, createdAt);
}

type NotificationState = {
  notifications: Notification[];
  persona: ViewPersona;
  // Swaps in the mock feed of the previewed role (UI-only)
  seedPersona: (persona: ViewPersona) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  addNotification: (notification: Omit<Notification, 'status'>) => void;
  unreadCount: () => number;
  receiveKafkaEvent: (event: KafkaNotificationPayload) => void;
};

export const useNotificationStore = create<NotificationState>()(
  // To enable persistence across refreshes, uncomment the persist wrapper below:
  // persist(
  (set, get) => ({
    notifications: PERSONA_NOTIFICATIONS.f0,
    persona: 'f0',

    seedPersona: (persona) => {
      if (get().persona === persona) return;
      set({ persona, notifications: PERSONA_NOTIFICATIONS[persona] });
    },

    markAsRead: (id) =>
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, status: 'read' as const } : n
        )
      })),

    markAllAsRead: () =>
      set((state) => ({
        notifications: state.notifications.map((n) => ({
          ...n,
          status: 'read' as const
        }))
      })),

    removeNotification: (id) =>
      set((state) => ({
        notifications: state.notifications.filter((n) => n.id !== id)
      })),

    addNotification: (notification) =>
      set((state) => ({
        notifications: [{ ...notification, status: 'unread' as const }, ...state.notifications]
      })),

    unreadCount: () => get().notifications.filter((n) => n.status === 'unread').length,
    receiveKafkaEvent: (event) => {
      const notification = mapKafkaEventToNotification(event);
      get().addNotification(notification);
    }
  })
  //   ,
  //   { name: 'notifications' }
  // )
);
