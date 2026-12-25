import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { tradeDetailHref } from '@/config/routes';
import { TradeDetailView } from '@/features/trades/components/trade-detail-view';
import { fetchTradeForViewer, unwrapTradeResult } from '@/features/trades/server/load-trade';

interface TradeDetailPageProps {
  params: Promise<{ ticket: string }>;
}

// Next passes dynamic page params still percent-encoded
function decodeTicket(param: string): string {
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
}

export async function generateMetadata({ params }: TradeDetailPageProps): Promise<Metadata> {
  const ticket = decodeTicket((await params).ticket);
  const t = await getTranslations('trade.meta');
  return {
    title: t('title', { ticket }),
    description: t('description', { ticket })
  };
}

export default async function TradeDetailPage({ params }: TradeDetailPageProps) {
  const ticket = decodeTicket((await params).ticket);
  // Each role only gets its own slice of the trade; out-of-scope tickets render 404
  const result = await fetchTradeForViewer(ticket);
  const trade = await unwrapTradeResult(result, tradeDetailHref(ticket));

  return <TradeDetailView trade={trade} />;
}
