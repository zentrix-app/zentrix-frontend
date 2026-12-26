import { getTranslations } from 'next-intl/server';
import { ZAvatar, ZPill, ZTable, ZTd, ZTh } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import { RecipientRole, TradeScope, type BranchTradeDetail, type TradeDetail } from '../types';

interface MoneyFlowTableProps {
  trade: TradeDetail | BranchTradeDetail;
}

export async function MoneyFlowTable({ trade }: MoneyFlowTableProps) {
  const t = await getTranslations('trade');
  const { recipients } = trade;
  const totalShare = recipients.reduce((sum, r) => sum + r.sharePercent, 0);
  const totalOriginal = recipients.reduce((sum, r) => sum + r.original, 0);
  const totalClawback = recipients.reduce((sum, r) => sum + r.clawback, 0);

  return (
    <ZTable>
      <thead>
        <tr>
          <ZTh>{t('table.recipient')}</ZTh>
          <ZTh align='right'>
            {trade.scope === TradeScope.BRANCH ? t('table.branchRate') : t('table.effectiveRate')}
          </ZTh>
          <ZTh align='right'>{t('table.original')}</ZTh>
          <ZTh align='right'>{t('table.clawback')}</ZTh>
          <ZTh align='right'>{t('table.final', { currency: trade.currency })}</ZTh>
        </tr>
      </thead>
      <tbody>
        {recipients.map((r) => (
          <tr key={r.id}>
            <ZTd>
              <span className='flex items-center gap-3'>
                <ZAvatar initials={r.initials} tone={r.avatarTone} size='sm' />
                <span className='font-semibold'>
                  {r.role === RecipientRole.SELF ? t('you') : r.name}
                </span>
                <ZPill tone='neu' className='h-5 text-[11px]'>
                  {r.level}
                </ZPill>
              </span>
            </ZTd>
            <ZTd align='right' className='text-z-text2'>
              {formatPercent(r.sharePercent)}
            </ZTd>
            <ZTd align='right'>{formatAmount(r.original)}</ZTd>
            <ZTd align='right' className='text-z-down-text'>
              {formatSigned(-r.clawback)}
            </ZTd>
            <ZTd align='right' className='font-bold'>
              {formatAmount(r.original - r.clawback)}
            </ZTd>
          </tr>
        ))}
        <tr>
          <ZTd className='font-bold'>{t('table.total')}</ZTd>
          <ZTd align='right' className='text-z-text2'>
            {formatPercent(totalShare)}
          </ZTd>
          <ZTd align='right' className='font-semibold'>
            {formatAmount(totalOriginal)}
          </ZTd>
          <ZTd align='right' className='text-z-down-text font-semibold'>
            {formatSigned(-totalClawback)}
          </ZTd>
          <ZTd align='right' className='font-extrabold'>
            {formatAmount(totalOriginal - totalClawback)}
          </ZTd>
        </tr>
      </tbody>
    </ZTable>
  );
}
