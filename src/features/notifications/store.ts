import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ViewPersona } from '@/lib/view-persona';
import { notificationService } from './service';
import { NOTIFICATION_STORAGE_KEYS } from './constants';
import { mapKafkaEventToNotification } from './kafka-mappers';
import type { KafkaNotificationPayload, Notification } from './types';

export type { Notification, KafkaNotificationPayload };
export {
  NotificationKind,
  NotificationKindEnum,
  KafkaNotificationTopic,
  KafkaNotificationTopicEnum,
  NotificationChannel,
  NotificationChannelEnum
} from './types';
export { mapKafkaEventToNotification };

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
      notifications: [],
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
        set({ persona });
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
      name: NOTIFICATION_STORAGE_KEYS.PERSIST,
      partialize: (state) => ({ readIds: state.readIds })
    }
  )
);
