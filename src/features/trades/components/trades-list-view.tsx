import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZButton, ZCard, ZCardBody } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { NoAgentNotice } from '@/features/home/components/no-agent-notice';
import { RateGapNotice } from '@/features/home/components/rate-gap-notice';
import type { RateGap } from '@/features/network/types';
import type { PaginationMeta } from '@/lib/services/service-types';
import { FALLBACK_TRADE_SCOPE } from '../constants';
import type { TradeListItem, TradeMemberOption, TradeScope } from '../types';
import { TradesLedger } from './trades-ledger';

interface TradesListViewProps {
  trades: TradeListItem[];
  members?: TradeMemberOption[];
  showTraderColumn?: boolean;
  scope?: TradeScope;
  pagination?: PaginationMeta;
  // The broker can take a trader out of a branch; his past trades stay
  hasNoAgent?: boolean;
  rateGaps?: RateGap[];
  snapshotAt?: string;
  latestAt?: string;
}

export async function TradesListView({
  trades,
  members = [],
  showTraderColumn = false,
  scope = FALLBACK_TRADE_SCOPE,
  pagination,
  hasNoAgent = false,
  rateGaps = [],
  snapshotAt,
  latestAt
}: TradesListViewProps) {
  const t = await getTranslations('trade.list');

  return (
    <PageContainer
      pageTitle={t('title')}
      pageDescription={t('description')}
      pageHeaderAction={
        showTraderColumn ? (
          <ZButton asChild>
            <Link href={ROUTES.DASHBOARD.NETWORK}>
              <Icons.zNetwork size={16} />
              {t('backToNetwork')}
            </Link>
          </ZButton>
        ) : undefined
      }
    >
      {hasNoAgent && <NoAgentNotice />}
      <RateGapNotice gaps={rateGaps} />
      <ZCard>
        <ZCardBody className='p-0 max-[700px]:p-0'>
          <TradesLedger
            trades={trades}
            members={members}
            showTraderColumn={showTraderColumn}
            scope={scope}
            pagination={pagination}
            snapshotAt={snapshotAt}
            latestAt={latestAt}
          />
        </ZCardBody>
      </ZCard>
    </PageContainer>
  );
}
