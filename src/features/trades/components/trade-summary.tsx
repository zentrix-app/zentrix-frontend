import { getTranslations } from 'next-intl/server';
import { ZCard, zText } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { TradeScope, type TradeView } from '../types';
import { AutoCount } from '@/components/zentrix/motion';

interface TradeSummaryProps {
  trade: TradeView;
}

interface SummaryFigures {
  sourceLabel: string;
  source: number;
  clawback: number;
  // Omitted when only one person shares the amount
  showNet: boolean;
  finalLabel: string;
  final: number;
}

export async function TradeSummary({ trade }: TradeSummaryProps) {
  const t = await getTranslations('trade.summary');
  const clawback = trade.clawback?.amount ?? 0;

  let figures: SummaryFigures;
  if (trade.scope === TradeScope.OWN) {
    figures = {
      sourceLabel: t('rebate'),
      source: trade.rebate,
      clawback: trade.rebateClawback,
      showNet: false,
      finalLabel: t('youReceive'),
      final: trade.rebate - trade.rebateClawback
    };
  } else {
    const self = trade.recipients[0];
    figures = {
      sourceLabel: trade.scope === TradeScope.EXCHANGE ? t('commission') : t('branchReceived'),
      source: trade.scope === TradeScope.EXCHANGE ? trade.commission : trade.branchAmount,
      clawback,
      showNet: true,
      finalLabel: t('youKeep'),
      final: self ? self.original - self.clawback : 0
    };
  }

  return (
    <ZCard aria-label={t('ariaLabel')}>
      <div className='grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))]'>
        <div className='px-6 py-5'>
          <div className={zText.eyebrow}>{figures.sourceLabel}</div>
          <div className={cn(zText.mid, 'mt-1')}>
            <AutoCount text={formatAmount(figures.source)} />{' '}
            <span className={cn(zText.unit, 'text-[13px]')}>{trade.currency}</span>
          </div>
        </div>
        <div className='border-z-line-soft border-l px-6 py-5'>
          <div className={zText.eyebrow}>{t('clawback')}</div>
          <div className={cn(zText.mid, 'text-z-down mt-1')}>
            <AutoCount text={formatSigned(-figures.clawback)} />
          </div>
        </div>
        {figures.showNet && (
          <div className='border-z-line-soft border-l px-6 py-5'>
            <div className={zText.eyebrow}>{t('net')}</div>
            <div className={cn(zText.mid, 'mt-1')}>
              <AutoCount text={formatAmount(figures.source - figures.clawback)} />
            </div>
          </div>
        )}
        <div className='border-z-line-soft bg-z-primary-softer border-l px-6 py-5'>
          <div className={cn(zText.eyebrow, 'text-z-primary-text')}>{figures.finalLabel}</div>
          <div className={cn(zText.mid, 'text-z-primary-text mt-1')}>
            <AutoCount text={formatAmount(figures.final)} />
          </div>
        </div>
      </div>
    </ZCard>
  );
}
