import { NextRequest, NextResponse } from 'next/server';
import { typedApiClient } from '@/lib/api-client';
import { CHART_DATA, NODE_STATS } from '@/constants/exchange-manager';

const BACKEND_URL = process.env.BACKEND_API_URL;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ exchangeId: string }> }
) {
  const { exchangeId } = await params;
  const { searchParams } = new URL(_req.url);
  const nodeId = searchParams.get('nodeId') ?? 'F0';
  const period = (searchParams.get('period') ?? 'day') as 'day' | 'month' | 'quarter' | 'year';

  if (!BACKEND_URL) {
    const stats = NODE_STATS[nodeId] ?? NODE_STATS['F0'];
    const chart = CHART_DATA[period];
    return NextResponse.json({ stats, chart });
  }

  try {
    const params = new URLSearchParams({ period, nodeId });
    const data = await typedApiClient<{ stats: unknown; chart: unknown }>(
      `${BACKEND_URL}/api/exchanges/${exchangeId}/metrics?${params}`
    );
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    const statusCode = (err as { statusCode?: number }).statusCode ?? 500;
    return NextResponse.json({ message }, { status: statusCode });
  }
}
