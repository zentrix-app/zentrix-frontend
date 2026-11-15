'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export interface AdminProfile {
  id: string;
  email: string;
  role: string;
}

export function useAdminAuth() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    data: admin,
    isLoading,
    error
  } = useQuery<AdminProfile | null>({
    queryKey: ['admin', 'me'],
    queryFn: async () => {
      const res = await fetch('/api/auth/admin-me');
      if (!res.ok) {
        return null;
      }
      const json = await res.json();
      return json?.data?.admin || null;
    },
    staleTime: 5 * 60 * 1000,
    retry: false
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await fetch('/api/auth/admin-logout', { method: 'POST' });
    },
    onSuccess: () => {
      queryClient.setQueryData(['admin', 'me'], null);
      toast.success('Đã đăng xuất khỏi tài khoản Quản trị!');
      router.push('/admin/login');
      router.refresh();
    }
  });

  return {
    admin,
    isAuthenticated: !!admin,
    isLoading,
    error,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending
  };
}
