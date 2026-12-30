import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZBreadcrumb } from '@/components/zentrix/breadcrumb';
import {
  ZButton,
  ZGrid,
  ZPill,
  zPhoneIconOnly,
  zSpan,
  zText
} from '@/components/zentrix/primitives';
import { newSupportTicketHref, ROUTES } from '@/config/routes';
import { SupportCategory } from '@/features/support/types';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { TRADE_STATUS_TONE } from '../constants';
import { RecipientRole, TradeScope, TradeStatus, type TradeView } from '../types';
import { formatDateTime } from '@/lib/format-date';
import { BackToLedgerButton } from './back-to-ledger-button';
import { ClawbackExplainer } from './clawback-explainer';
import { CopyLinkButton } from './copy-link-button';
import { MoneyFlowCard } from './money-flow-card';
import { MoneyFlowDiagram } from './money-flow-diagram';
import { MoneyFlowTable } from './money-flow-table';
import { OwnRebateCard } from './own-rebate-card';
import { TradeSummary } from './trade-summary';
import { TradeTimeline } from './trade-timeline';
import { WaitingShareCard } from './waiting-share-card';

interface TradeDetailViewProps {
  trade: TradeView;
}

function TradeShareCard({ trade }: TradeDetailViewProps) {
  if (trade.status === TradeStatus.WAITING) return <WaitingShareCard trade={trade} />;
  if (trade.scope === TradeScope.OWN) return <OwnRebateCard trade={trade} />;
  return (
    <MoneyFlowCard
      diagram={<MoneyFlowDiagram trade={trade} />}
      table={<MoneyFlowTable trade={trade} />}
    />
  );
}

export async function TradeDetailView({ trade }: TradeDetailViewProps) {
  const t = await getTranslations('trade');
  // F2 sees the trade as their own; agents see it under the trader's name
  const trader =
    trade.scope === TradeScope.OWN
      ? undefined
      : trade.recipients.find((r) => r.role === RecipientRole.TRADER);
  const rootCrumb =
    trade.scope === TradeScope.OWN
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
          <ZPill tone={TRADE_STATUS_TONE[trade.status]} dot className='tracking-normal'>
            {t(`status.${trade.status}`)}
          </ZPill>
        </span>
      }
      pageDescription={t.rich('header.description', {
        ticket: trade.ticket,
        account: trade.mt5Account,
        closedAt: formatDateTime(trade.closedAt),
        mono: (chunks) => <span className={zText.mono}>{chunks}</span>
      })}
      pageHeaderAction={
        <>
          <BackToLedgerButton />
          <CopyLinkButton />
          <ZButton asChild>
            <Link href={newSupportTicketHref(SupportCategory.COMMISSION, trade.ticket)}>
              <Icons.help size={16} />
              {t('actions.askSupport')}
            </Link>
          </ZButton>
          {trade.brokerUrl && (
            <ZButton asChild className={zPhoneIconOnly.button}>
              <a href={trade.brokerUrl} target='_blank' rel='noreferrer'>
                <Icons.zExternal size={16} />
                <span className={zPhoneIconOnly.label}>
                  {t('actions.openOnBroker', { broker: trade.broker })}
                </span>
              </a>
            </ZButton>
          )}
        </>
      }
    >
      <TradeSummary trade={trade} />
      <ZGrid>
        <TradeShareCard trade={trade} />
        <div className={cn(zSpan(4), 'flex min-w-0 flex-col gap-5 max-[700px]:gap-3')}>
          <TradeTimeline trade={trade} />
          {trade.clawback && <ClawbackExplainer trade={trade} />}
        </div>
      </ZGrid>
    </PageContainer>
  );
}
