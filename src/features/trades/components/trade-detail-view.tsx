import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZButton, ZGrid, ZPill, type ZTone, zSpan, zText } from '@/components/zentrix/primitives';
import { newSupportTicketHref } from '@/config/routes';
import { SupportCategory } from '@/features/support/types';
import { formatDateTime } from '@/lib/format-date';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { TradeStatus, type TradeView } from '../types';
import { BackToLedgerButton } from './back-to-ledger-button';
import { ClawbackExplainer } from './clawback-explainer';
import { ShareStatePill } from './share-state';
import { TradeMoneyCard } from './trade-money-card';
import { TradeTimeline } from './trade-timeline';

const statusTone: Record<TradeStatus, ZTone> = {
  [TradeStatus.SETTLED]: 'up',
  [TradeStatus.PARTIAL_CLAWBACK]: 'warn',
  [TradeStatus.FULL_CLAWBACK]: 'down'
};

interface TradeDetailViewProps {
  trade: TradeView;
}

export async function TradeDetailView({ trade }: TradeDetailViewProps) {
  const t = await getTranslations('trade');

  return (
    <PageContainer
      pageTitle={
        <span className='flex flex-wrap items-center gap-3'>
          <span>
            {t('header.title', { symbol: trade.symbol, volume: formatAmount(trade.volume) })}
          </span>
          {trade.mine ? (
            <ShareStatePill mine={trade.mine} className='tracking-normal' />
          ) : (
            <ZPill tone={statusTone[trade.status]} dot className='tracking-normal'>
              {t(`status.${trade.status}`)}
            </ZPill>
          )}
        </span>
      }
      pageDescription={t.rich('header.description', {
        ticket: trade.ticket,
        account: trade.mt5Account,
        closedAt: formatDateTime(trade.closedAt),
        mono: (chunks) => <span className={cn(zText.mono, 'break-all')}>{chunks}</span>
      })}
      pageHeaderAction={
        <>
          <BackToLedgerButton />
          <ZButton asChild>
            <Link href={newSupportTicketHref(SupportCategory.COMMISSION, trade.ticket)}>
              <Icons.help size={16} />
              {t('actions.askSupport')}
            </Link>
          </ZButton>
        </>
      }
    >
      <ZGrid>
        <TradeMoneyCard trade={trade} />
        <div className={cn(zSpan(4), 'flex min-w-0 flex-col gap-5 max-[700px]:gap-3')}>
          <TradeTimeline trade={trade} />
          {trade.clawback && <ClawbackExplainer trade={trade} />}
        </div>
      </ZGrid>
    </PageContainer>
  );
}
