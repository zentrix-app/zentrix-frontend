import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZButton, ZCard, ZCardBody } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import type { PaginationMeta } from '@/lib/services/service-types';
import { FALLBACK_TRADE_SCOPE } from '../constants';
import type {
  TradeListItem,
  TradeMemberOption,
  TradeScopeEnum,
  TradesLedgerFilters
} from '../types';
import { TradesLedger } from './trades-ledger';

interface TradesListViewProps {
  trades: TradeListItem[];
  members?: TradeMemberOption[];
  initialFilters?: Partial<TradesLedgerFilters>;
  showTraderColumn?: boolean;
  scope?: TradeScopeEnum;
  pagination?: PaginationMeta;
}

export async function TradesListView({
  trades,
  members = [],
  initialFilters,
  showTraderColumn = false,
  scope = FALLBACK_TRADE_SCOPE,
  pagination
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
      <ZCard>
        <ZCardBody className='p-0 pt-0'>
          <TradesLedger
            trades={trades}
            members={members}
            initialFilters={initialFilters}
            showTraderColumn={showTraderColumn}
            scope={scope}
            pagination={pagination}
          />
        </ZCardBody>
      </ZCard>
    </PageContainer>
  );
}
