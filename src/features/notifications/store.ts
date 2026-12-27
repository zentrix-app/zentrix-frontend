import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { notificationService } from './service';
import { NOTIFICATION_STORAGE_KEYS } from './constants';
import { mapKafkaEventToNotification } from './kafka-mappers';
import { NotificationStatus, type KafkaNotificationPayload, type Notification } from './types';

export type { Notification, KafkaNotificationPayload };
export { NotificationKind, KafkaNotificationTopic, NotificationChannel } from './types';
export { mapKafkaEventToNotification };

type NotificationState = {
  notifications: Notification[];
  readIds: string[];
  // Syncs remote notifications while preserving persisted read states
  syncWithRemote: (items: Notification[]) => void;
  markAsRead: (id: string) => void;
  // Local only; useMarkAllAsReadMutation saves it on the server first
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
      readIds: [],

      syncWithRemote: (items) => {
        const { readIds } = get();
        const mapped: Notification[] = items.map((n) => ({
          ...n,
          status: readIds.includes(n.id) ? NotificationStatus.READ : n.status
        }));
        set({ notifications: mapped });
      },

      markAsRead: (id) => {
        set((state) => {
          const newReadIds = state.readIds.includes(id) ? state.readIds : [...state.readIds, id];
          return {
            readIds: newReadIds,
            notifications: state.notifications.map((n) =>
              n.id === id ? { ...n, status: NotificationStatus.READ } : n
            )
          };
        });
        void notificationService.markAsRead(id);
      },

      markAllAsRead: () =>
        set((state) => {
          const allIds = state.notifications.map((n) => n.id);
          const newReadIds = Array.from(new Set([...state.readIds, ...allIds]));
          return {
            readIds: newReadIds,
            notifications: state.notifications.map((n) => ({
              ...n,
              status: NotificationStatus.READ
            }))
          };
        }),

      removeNotification: (id) =>
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id)
        })),

      addNotification: (notification) =>
        set((state) => {
          const { readIds } = get();
          const status = readIds.includes(notification.id)
            ? NotificationStatus.READ
            : NotificationStatus.UNREAD;
          return {
            notifications: [{ ...notification, status }, ...state.notifications]
          };
        }),

      unreadCount: () =>
        get().notifications.filter((n) => n.status === NotificationStatus.UNREAD).length,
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
