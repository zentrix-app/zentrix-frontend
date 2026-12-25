import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZBreadcrumb } from '@/components/zentrix/breadcrumb';
import { ZButton, ZGrid, ZPill, type ZTone, zSpan, zText } from '@/components/zentrix/primitives';
import { newSupportTicketHref, ROUTES } from '@/config/routes';
import { SupportCategory } from '@/features/support/types';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { TradeStatus, TradeView } from '../types';
import { formatTradeDateTime } from '../format';
import { ClawbackExplainer } from './clawback-explainer';
import { CopyLinkButton } from './copy-link-button';
import { MoneyFlowCard } from './money-flow-card';
import { MoneyFlowDiagram } from './money-flow-diagram';
import { MoneyFlowTable } from './money-flow-table';
import { OwnRebateCard } from './own-rebate-card';
import { TradeSummary } from './trade-summary';
import { TradeTimeline } from './trade-timeline';

const statusTone: Record<TradeStatus, ZTone> = {
  settled: 'up',
  partialClawback: 'warn',
  fullClawback: 'down'
};

interface TradeDetailViewProps {
  trade: TradeView;
}

export async function TradeDetailView({ trade }: TradeDetailViewProps) {
  const t = await getTranslations('trade');
  // F2 sees the trade as their own; agents see it under the trader's name
  const trader =
    trade.scope === 'own' ? undefined : trade.recipients.find((r) => r.role === 'trader');
  const rootCrumb =
    trade.scope === 'own'
      ? { label: t('breadcrumb.myTrades'), href: ROUTES.DASHBOARD.TRADES }
      : { label: t('breadcrumb.trades'), href: ROUTES.DASHBOARD.TRADES };

  return (
    <PageContainer
      pageBreadcrumb={
        <ZBreadcrumb
          ariaLabel={t('breadcrumb.ariaLabel')}
          items={[
            rootCrumb,
            ...(trader ? [{ label: trader.name, href: ROUTES.DASHBOARD.NETWORK }] : []),
            { label: t('breadcrumb.ticket', { ticket: trade.ticket }) }
          ]}
        />
      }
      pageTitle={
        <span className='flex flex-wrap items-center gap-3'>
          <span>
            {t('header.title', { symbol: trade.symbol, volume: formatAmount(trade.volume) })}
          </span>
          <ZPill tone={statusTone[trade.status]} dot className='tracking-normal'>
            {t(`status.${trade.status}`)}
          </ZPill>
        </span>
      }
      pageDescription={t.rich('header.description', {
        ticket: trade.ticket,
        account: trade.mt5Account,
        closedAt: formatTradeDateTime(trade.closedAt),
        mono: (chunks) => <span className={zText.mono}>{chunks}</span>
      })}
      pageHeaderAction={
        <>
          <CopyLinkButton />
          <ZButton asChild>
            <Link href={newSupportTicketHref(SupportCategory.COMMISSION, trade.ticket)}>
              <Icons.help size={16} />
              {t('actions.askSupport')}
            </Link>
          </ZButton>
          {trade.brokerUrl && (
            <ZButton asChild>
              <a href={trade.brokerUrl} target='_blank' rel='noreferrer'>
                <Icons.zExternal size={16} />
                {t('actions.openOnBroker', { broker: trade.broker })}
              </a>
            </ZButton>
          )}
        </>
      }
    >
      <TradeSummary trade={trade} />
      <ZGrid>
        {trade.scope === 'own' ? (
          <OwnRebateCard trade={trade} />
        ) : (
          <MoneyFlowCard
            diagram={<MoneyFlowDiagram trade={trade} />}
            table={<MoneyFlowTable trade={trade} />}
          />
        )}
        <div className={cn(zSpan(4), 'flex min-w-0 flex-col gap-5')}>
          <TradeTimeline trade={trade} />
          {trade.clawback && <ClawbackExplainer trade={trade} />}
        </div>
      </ZGrid>
    </PageContainer>
  );
}
