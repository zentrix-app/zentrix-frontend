import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ROUTES } from '@/config/routes';
import { TradeDetailView } from '@/features/trades/components/trade-detail-view';
import { fetchTradeForViewer, unwrapTradeResult } from '@/features/trades/server/load-trade';

interface TradeDetailPageProps {
  params: Promise<{ ticket: string }>;
}

export async function generateMetadata({ params }: TradeDetailPageProps): Promise<Metadata> {
  const { ticket } = await params;
  const t = await getTranslations('trade.meta');
  return {
    title: t('title', { ticket }),
    description: t('description', { ticket })
  };
}

export default async function TradeDetailPage({ params }: TradeDetailPageProps) {
  const { ticket } = await params;
  // Each role only gets its own slice of the trade; out-of-scope tickets render 404
  const result = await fetchTradeForViewer(ticket);
  const trade = unwrapTradeResult(
    result,
    `${ROUTES.DASHBOARD.TRADES}/${encodeURIComponent(ticket)}`
  );

  return <TradeDetailView trade={trade} />;
}
