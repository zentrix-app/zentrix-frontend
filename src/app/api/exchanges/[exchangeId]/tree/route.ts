import { NextRequest, NextResponse } from 'next/server';
import { typedApiClient } from '@/lib/api-client';
import { F0_TREE, F1_TREE } from '@/constants/exchange-manager';

type Tier = 'F0' | 'F1' | 'F2';
const BACKEND_URL = process.env.BACKEND_API_URL;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ exchangeId: string }> }
) {
  const { exchangeId } = await params;
  const { searchParams } = new URL(_req.url);
  const tier = (searchParams.get('tier') ?? 'F0') as Tier;

  if (!BACKEND_URL) {
    if (tier === 'F0') {
      return NextResponse.json(F0_TREE);
    } else if (tier === 'F1') {
      return NextResponse.json(F1_TREE);
    }
    return NextResponse.json({ nodes: [], edges: [] });
  }

  try {
    const data = await typedApiClient<{ nodes: unknown[]; edges: unknown[] }>(
      `${BACKEND_URL}/api/exchanges/${exchangeId}/tree?tier=${tier}`
    );
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    const statusCode = (err as { statusCode?: number }).statusCode ?? 500;
    return NextResponse.json({ message }, { status: statusCode });
  }
}
