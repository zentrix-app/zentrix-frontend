import type { Rebate, RebateSummary } from '@/types/rebate';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

export async function getRebates(token: string): Promise<Rebate[]> {
  const res = await fetch(`${API_BASE}/rebates`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to fetch rebates');
  return res.json();
}

export async function getRebateSummary(token: string): Promise<RebateSummary> {
  const res = await fetch(`${API_BASE}/rebates/summary`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to fetch rebate summary');
  return res.json();
}

export async function requestWithdrawal(
  token: string,
  amount: number
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/rebates/withdraw`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ amount }),
  });
  if (!res.ok) throw new Error('Withdrawal request failed');
  return res.json();
}