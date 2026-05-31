import { NextResponse } from 'next/server';
import { typedApiClient } from '@/lib/api-client';
import { EXCHANGES, EXCHANGES_CARDS } from '@/constants/exchange-manager';

const BACKEND_URL = process.env.BACKEND_API_URL;

export async function GET() {
  if (!BACKEND_URL) {
    return NextResponse.json({ exchanges: EXCHANGES, exchangesCards: EXCHANGES_CARDS });
  }

  try {
    const data = await typedApiClient<{ exchanges: unknown[]; exchangesCards: unknown[] }>(
      `${BACKEND_URL}/api/exchanges`
    );
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    const statusCode = (err as { statusCode?: number }).statusCode ?? 500;
    return NextResponse.json({ message }, { status: statusCode });
  }
}
