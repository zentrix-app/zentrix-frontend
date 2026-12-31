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
  // Tenant user the inbox belongs to; empty without a membership
  ownerId: string;
  readIdsByOwner: Record<string, string[]>;
  // Syncs the owner's remote notifications while preserving persisted read states
  syncWithRemote: (items: Notification[], ownerId?: string) => void;
  markAsRead: (id: string) => void;
  // Local only; useMarkAllAsReadMutation saves it on the server first
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  addNotification: (notification: Omit<Notification, 'status'>) => void;
  unreadCount: () => number;
  receiveKafkaEvent: (event: KafkaNotificationPayload) => void;
};

const readIdsOf = ({ ownerId, readIdsByOwner }: NotificationState): string[] =>
  readIdsByOwner[ownerId] ?? [];

const withRead = (state: NotificationState, ids: string[]) => ({
  ...state.readIdsByOwner,
  [state.ownerId]: [...new Set([...readIdsOf(state), ...ids])]
});

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      notifications: [],
      ownerId: '',
      readIdsByOwner: {},

      syncWithRemote: (items, ownerId = '') => {
        const readIds = get().readIdsByOwner[ownerId] ?? [];
        const mapped: Notification[] = items.map((n) => ({
          ...n,
          status: readIds.includes(n.id) ? NotificationStatus.READ : n.status
        }));
        set({ ownerId, notifications: mapped });
      },

      markAsRead: (id) => {
        set((state) => ({
          readIdsByOwner: withRead(state, [id]),
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, status: NotificationStatus.READ } : n
          )
        }));
        void notificationService.markAsRead(id);
      },

      markAllAsRead: () =>
        set((state) => ({
          readIdsByOwner: withRead(
            state,
            state.notifications.map((n) => n.id)
          ),
          notifications: state.notifications.map((n) => ({
            ...n,
            status: NotificationStatus.READ
          }))
        })),

      removeNotification: (id) =>
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id)
        })),

      addNotification: (notification) =>
        set((state) => {
          const status = readIdsOf(state).includes(notification.id)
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
      partialize: (state) => ({ readIdsByOwner: state.readIdsByOwner })
    }
  )
);
