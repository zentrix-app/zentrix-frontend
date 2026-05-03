import type { User, UserStats } from '@/types/user';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

export async function getCurrentUser(token: string): Promise<User> {
  const res = await fetch(`${API_BASE}/users/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to fetch user');
  return res.json();
}

export async function getUserStats(token: string): Promise<UserStats> {
  const res = await fetch(`${API_BASE}/users/me/stats`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}

export async function updateUser(
  token: string,
  data: Partial<Pick<User, 'name' | 'phone' | 'avatarUrl'>>
): Promise<User> {
  const res = await fetch(`${API_BASE}/users/me`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update user');
  return res.json();
}