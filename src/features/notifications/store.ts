import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ROUTES } from '@/config/routes';
import type { ViewPersona } from '@/lib/view-persona';
import { PERSONA_NOTIFICATIONS } from './mock';
import { notificationService } from './service';
import {
  type Notification,
  type NotificationKind,
  NotificationKindEnum,
  type KafkaNotificationPayload,
  type KafkaNotificationTopic,
  KafkaNotificationTopicEnum,
  type NotificationChannel,
  NotificationChannelEnum
} from './types';

export type {
  Notification,
  NotificationKind,
  KafkaNotificationPayload,
  KafkaNotificationTopic,
  NotificationChannel
};
export { NotificationKindEnum, KafkaNotificationTopicEnum, NotificationChannelEnum };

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
  readIds: string[];
  // Syncs remote notifications while preserving persisted read states
  syncWithRemote: (items: Notification[]) => void;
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
  persist(
    (set, get) => ({
      notifications: PERSONA_NOTIFICATIONS.f0,
      persona: 'f0',
      readIds: [],

      syncWithRemote: (items) => {
        const { readIds } = get();
        const mapped: Notification[] = items.map((n) => ({
          ...n,
          status: readIds.includes(n.id) ? ('read' as const) : n.status
        }));
        set({ notifications: mapped });
      },

      seedPersona: (persona) => {
        if (get().persona === persona && get().notifications.length > 0) return;
        const { readIds } = get();
        const fallback = PERSONA_NOTIFICATIONS[persona] || PERSONA_NOTIFICATIONS.f0;
        const mapped = fallback.map((n) => ({
          ...n,
          status: readIds.includes(n.id) ? ('read' as const) : n.status
        }));
        set({ persona, notifications: mapped });
      },

      markAsRead: (id) => {
        set((state) => {
          const newReadIds = state.readIds.includes(id) ? state.readIds : [...state.readIds, id];
          return {
            readIds: newReadIds,
            notifications: state.notifications.map((n) =>
              n.id === id ? { ...n, status: 'read' as const } : n
            )
          };
        });
        void notificationService.markAsRead(id);
      },

      markAllAsRead: () => {
        set((state) => {
          const allIds = state.notifications.map((n) => n.id);
          const newReadIds = Array.from(new Set([...state.readIds, ...allIds]));
          return {
            readIds: newReadIds,
            notifications: state.notifications.map((n) => ({
              ...n,
              status: 'read' as const
            }))
          };
        });
        void notificationService.markAllAsRead();
      },

      removeNotification: (id) =>
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id)
        })),

      addNotification: (notification) =>
        set((state) => {
          const { readIds } = get();
          const status = readIds.includes(notification.id)
            ? ('read' as const)
            : ('unread' as const);
          return {
            notifications: [{ ...notification, status }, ...state.notifications]
          };
        }),

      unreadCount: () => get().notifications.filter((n) => n.status === 'unread').length,
      receiveKafkaEvent: (event) => {
        const notification = mapKafkaEventToNotification(event);
        get().addNotification(notification);
      }
    }),
    {
      name: 'zentrix-notifications-storage',
      partialize: (state) => ({ readIds: state.readIds })
    }
  )
);
