import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_STALE_TIME_MS } from '@/config/constants';
import { useAppUser } from '@/lib/auth';
import { notificationKeys } from '@/lib/query-keys';
import { notificationService } from './service';
import { useNotificationStore } from './store';
import type { NotificationsResponse } from './types';
import type { ViewPersona } from '@/lib/view-persona';

export { notificationKeys };

export function useNotificationsQuery(_persona?: ViewPersona) {
  const syncWithRemote = useNotificationStore((s) => s.syncWithRemote);
  const { user, isLoaded } = useAppUser();
  const ownerId = user?.tenantUserId;

  return useQuery<NotificationsResponse>({
    queryKey: notificationKeys.list(ownerId),
    // The read states below belong to the signed-in member
    enabled: isLoaded,
    queryFn: async ({ signal }) => {
      const data = await notificationService.getNotifications({ signal });
      syncWithRemote(data?.notifications || [], ownerId);
      return data;
    },
    staleTime: QUERY_STALE_TIME_MS.REALTIME,
    refetchOnMount: true,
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

/** Resolves to false when the server refused; the notices then stay unread so it can be retried. */
export function useMarkAllAsReadMutation() {
  const queryClient = useQueryClient();
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);

  return useMutation({
    mutationFn: async () => {
      const saved = await notificationService.markAllAsRead();
      if (saved) markAllAsRead();
      return saved;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    }
  });
}

export function useEmailPreference() {
  return useQuery({
    queryKey: notificationKeys.preferences(),
    queryFn: ({ signal }) => notificationService.getEmailEnabled({ signal })
  });
}

export function useSetEmailPreference() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) => notificationService.setEmailEnabled(enabled),
    onSuccess: (_saved, enabled) => {
      queryClient.setQueryData(notificationKeys.preferences(), enabled);
    }
  });
}
