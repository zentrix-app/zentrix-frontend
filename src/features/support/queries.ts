import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supportKeys } from '@/lib/query-keys';
import { SUPPORT_REFRESH_MS } from './constants';
import { supportService } from './service';
import { SupportStatus, type NewSupportTicket } from './types';

export function useSupportTickets(page: number) {
  return useQuery({
    queryKey: supportKeys.list(page),
    queryFn: ({ signal }) => supportService.listTickets(page, { signal }),
    placeholderData: keepPreviousData,
    // Replies come from admins, so what is cached may already be old
    staleTime: 0
  });
}

export function useSupportTicket(id: string) {
  return useQuery({
    queryKey: supportKeys.detail(id),
    queryFn: ({ signal }) => supportService.getTicket(id, { signal }),
    staleTime: 0,
    refetchInterval: ({ state }) =>
      state.data && state.data.status !== SupportStatus.CLOSED ? SUPPORT_REFRESH_MS : false
  });
}

function useSupportMutation<V, R>(mutationFn: (variables: V) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // After an error too: an admin may have closed the ticket meanwhile
    onSettled: () => queryClient.invalidateQueries({ queryKey: supportKeys.all })
  });
}

export const useCreateTicket = () =>
  useSupportMutation((ticket: NewSupportTicket) => supportService.createTicket(ticket));

export const useReplyTicket = (id: string) =>
  useSupportMutation((body: string) => supportService.reply(id, body));

export const useCloseTicket = (id: string) =>
  useSupportMutation((_: void) => supportService.closeTicket(id));
