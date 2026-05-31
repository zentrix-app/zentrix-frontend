import { NextRequest, NextResponse } from 'next/server';
import { typedApiClient } from '@/lib/api-client';
import { TRANSACTIONS, CHART_DATA } from '@/constants/exchange-manager';

const BACKEND_URL = process.env.BACKEND_API_URL;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ exchangeId: string }> }
) {
  const { exchangeId } = await params;
  const { searchParams } = new URL(_req.url);
  const nodeId = searchParams.get('nodeId');
  const period = (searchParams.get('period') ?? 'day') as 'day' | 'month' | 'quarter' | 'year';

  if (!BACKEND_URL) {
    let filtered = [...TRANSACTIONS];
    const todayStr = '2026-05-30';
    if (nodeId) filtered = filtered.filter((t) => t.userId === nodeId);
    if (period === 'day') {
      filtered = filtered.filter((t) => t.createdAt === todayStr);
    } else if (period === 'month') {
      filtered = filtered.filter((t) => t.month === 'May');
    } else if (period === 'quarter') {
      filtered = filtered.filter((t) => t.quarter === 'Q2');
    }
    return NextResponse.json({ transactions: filtered, chart: CHART_DATA[period] });
  }

  try {
    const params = new URLSearchParams({ period });
    if (nodeId) params.set('nodeId', nodeId);
    const data = await typedApiClient<{ transactions: unknown[]; chart: unknown }>(
      `${BACKEND_URL}/api/exchanges/${exchangeId}/transactions?${params}`
    );
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    const statusCode = (err as { statusCode?: number }).statusCode ?? 500;
    return NextResponse.json({ message }, { status: statusCode });
  }
}
