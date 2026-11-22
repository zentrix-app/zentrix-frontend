import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationService } from './service';
import { useNotificationStore } from './store';
import type { NotificationsResponse } from './types';
import { PERSONA_NOTIFICATIONS } from './mock';
import type { ViewPersona } from '@/lib/view-persona';

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (persona?: string) => [...notificationKeys.all, 'list', persona ?? 'default'] as const
};

export function useNotificationsQuery(persona: ViewPersona = 'f0') {
  const syncWithRemote = useNotificationStore((s) => s.syncWithRemote);

  return useQuery<NotificationsResponse>({
    queryKey: notificationKeys.list(persona),
    queryFn: async ({ signal }) => {
      const data = await notificationService.getNotifications({ signal });
      if (data.notifications && data.notifications.length > 0) {
        syncWithRemote(data.notifications);
        return data;
      }

      // Fallback to seeded persona mock if backend has 0 records yet
      const fallbackItems = PERSONA_NOTIFICATIONS[persona] || PERSONA_NOTIFICATIONS.f0;
      syncWithRemote(fallbackItems);
      return {
        notifications: fallbackItems,
        total: fallbackItems.length,
        unreadCount: fallbackItems.filter((n) => n.status === 'unread').length
      };
    },
    staleTime: 30_000,
    refetchOnWindowFocus: true
  });
}

export function useMarkAsReadMutation() {
  const queryClient = useQueryClient();
  const markAsRead = useNotificationStore((s) => s.markAsRead);

  return useMutation({
    mutationFn: async (id: string) => {
      markAsRead(id);
      return notificationService.markAsRead(id);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    }
  });
}

export function useMarkAllAsReadMutation() {
  const queryClient = useQueryClient();
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);

  return useMutation({
    mutationFn: async () => {
      markAllAsRead();
      return notificationService.markAllAsRead();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    }
  });
}
