import { getTranslations } from 'next-intl/server';
import { ZCard, zStatStrip, zText } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { isHeld, ownShareOf } from '../own-share';
import { TradeScope, TradeStatus, type TradeView } from '../types';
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

const NOT_SPLIT_YET = '—';

const CELL_CLASS = cn('py-5', zStatStrip.cell);
const VALUE_CLASS = cn(zText.mid, zStatStrip.value, 'mt-1 max-[700px]:mt-0.5');

export async function TradeSummary({ trade }: TradeSummaryProps) {
  const t = await getTranslations('trade.summary');
  const own = ownShareOf(trade);
  const isWaiting = trade.status === TradeStatus.WAITING;
  const shareText = (amount: number) => (isWaiting ? NOT_SPLIT_YET : formatAmount(amount));

  let figures: SummaryFigures;
  if (trade.scope === TradeScope.OWN) {
    figures = {
      sourceLabel: t('rebate'),
      source: own.amount,
      clawback: own.recalled,
      showNet: false,
      finalLabel: isHeld(trade) ? t('yourShareHeld') : t('youReceive'),
      final: own.net
    };
  } else {
    figures = {
      sourceLabel: trade.scope === TradeScope.EXCHANGE ? t('commission') : t('branchReceived'),
      source: trade.scope === TradeScope.EXCHANGE ? trade.commission : trade.branchAmount,
      clawback: trade.clawback?.amount ?? 0,
      showNet: true,
      finalLabel: isHeld(trade) ? t('yourShareHeld') : t('youKeep'),
      final: own.net
    };
  }

  return (
    <ZCard aria-label={t('ariaLabel')}>
      <div
        className={cn(
          zStatStrip.grid,
          'grid-cols-[repeat(auto-fit,minmax(180px,1fr))] max-[700px]:grid-cols-2'
        )}
      >
        <div
          className={cn(
            CELL_CLASS,
            '[background:linear-gradient(var(--z-primary-softer),var(--z-primary-softer)),var(--z-surface)]',
            !figures.showNet && 'max-[700px]:col-span-2'
          )}
        >
          <div className={cn(zText.eyebrow, 'text-z-primary-text')}>{figures.finalLabel}</div>
          <div className={cn(VALUE_CLASS, 'text-z-primary-text')}>
            <AutoCount text={shareText(figures.final)} />{' '}
            <span className={cn(zText.unit, 'text-[13px]')}>{trade.currency}</span>
          </div>
        </div>
        <div className={CELL_CLASS}>
          <div className={zText.eyebrow}>{figures.sourceLabel}</div>
          <div className={VALUE_CLASS}>
            <AutoCount
              text={
                trade.scope === TradeScope.EXCHANGE
                  ? formatAmount(figures.source)
                  : shareText(figures.source)
              }
            />
          </div>
        </div>
        <div className={CELL_CLASS}>
          <div className={zText.eyebrow}>{t('clawback')}</div>
          <div className={cn(VALUE_CLASS, 'text-z-down')}>
            <AutoCount text={formatSigned(-figures.clawback)} />
          </div>
        </div>
        {figures.showNet && (
          <div className={CELL_CLASS}>
            <div className={zText.eyebrow}>{t('net')}</div>
            <div className={VALUE_CLASS}>
              <AutoCount text={shareText(figures.source - figures.clawback)} />
            </div>
          </div>
        )}
      </div>
    </ZCard>
  );
}
