import { useTranslations } from 'next-intl';
import { AutoCount } from '@/components/zentrix/motion';
import { ZCard, ZCardBody, ZKv, ZPill, zText } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { findSelf, ownShareOf } from '../own-share';
import {
  RecipientRole,
  TradeScope,
  type BranchTradeDetail,
  type TradeDetail,
  type TradeRecipient,
  type TradeView
} from '../types';

interface TradeMoneyCardProps {
  trade: TradeView;
}

type SharedTrade = TradeDetail | BranchTradeDetail;

const ROW_CLASS = 'text-[13px] [&>span:first-child]:min-w-0 [&>span:last-child]:shrink-0';

/** What the broker paid, then everyone else's part; what is left is the viewer's. */
function SplitRows({ trade }: { trade: SharedTrade }) {
  const t = useTranslations('trade.money');
  const { split } = trade;
  const isMaster = trade.scope === TradeScope.EXCHANGE;
  // An older backend does not tell an F1 what the broker paid
  const total = isMaster ? trade.commission : split?.total;
  const others = trade.recipients.filter((r) => r.role !== RecipientRole.SELF);

  function basis(recipient: TradeRecipient): string {
    if (isMaster) return t('ofBroker', { percent: formatPercent(recipient.sharePercent) });
    const agreed = recipient.role === RecipientRole.TRADER ? split?.r2 : null;
    return t('ofBranch', { percent: formatPercent(agreed ?? recipient.sharePercent) });
  }

  return (
    <>
      {total !== undefined && (
        <ZKv className={ROW_CLASS} label={t('brokerPaid')} value={formatAmount(total)} />
      )}
      {!isMaster && (
        <ZKv
          className={ROW_CLASS}
          label={
            typeof split?.r1 === 'number'
              ? `${t('branchReceived')} · ${t('ofBroker', { percent: formatPercent(split.r1) })}`
              : t('branchReceived')
          }
          value={formatAmount(trade.branchAmount)}
        />
      )}
      {others.map((recipient) => (
        <ZKv
          key={recipient.id}
          className={ROW_CLASS}
          label={
            <span className='flex flex-wrap items-center gap-x-1.5 gap-y-0.5'>
              <span className='text-z-fg break-all'>{recipient.name}</span>
              {isMaster && <ZPill className='h-5 px-2 text-[11px]'>{recipient.level}</ZPill>}
              <span>· {basis(recipient)}</span>
            </span>
          }
          value={formatAmount(recipient.original)}
        />
      ))}
    </>
  );
}

/** The viewer's own money of a trade and the way there, every figure once. */
export function TradeMoneyCard({ trade }: TradeMoneyCardProps) {
  const t = useTranslations('trade.money');
  const own = ownShareOf(trade);
  const isTrader = trade.scope === TradeScope.OWN;
  const self = trade.scope === TradeScope.EXCHANGE ? findSelf(trade.recipients) : undefined;

  return (
    <ZCard span={8} aria-label={t('title')} className='self-start'>
      <ZCardBody className='gap-4 pt-5 max-[700px]:gap-3 max-[700px]:pt-4'>
        <div>
          <div className={zText.eyebrow}>{t('own')}</div>
          <div className='mt-1 flex flex-wrap items-baseline gap-x-2.5'>
            <span
              className={cn(
                zText.big,
                'max-[700px]:text-[34px]',
                own.net > 0 && 'text-z-primary-text'
              )}
            >
              <AutoCount text={formatAmount(own.net)} />
            </span>
            <span className={zText.unit}>{trade.currency}</span>
            {self && (
              <span className='num text-z-muted text-[13px]'>
                {t('ofBroker', { percent: formatPercent(self.sharePercent) })}
              </span>
            )}
          </div>
        </div>
        <div className='border-z-line rounded-[14px] border px-3.5 py-1'>
          {isTrader ? (
            <>
              <ZKv
                className={ROW_CLASS}
                label={t('volume')}
                value={t('lots', { lots: formatAmount(trade.volume) })}
              />
              {/* One lot would repeat the amount above */}
              {typeof trade.perLot === 'number' && trade.perLot !== own.net && (
                <ZKv
                  className={ROW_CLASS}
                  label={t('perLot')}
                  value={`${formatAmount(trade.perLot)} ${trade.currency}`}
                />
              )}
            </>
          ) : (
            <SplitRows trade={trade} />
          )}
          {own.recalled > 0 && (
            <ZKv
              className={cn(ROW_CLASS, '[&>span:last-child]:text-z-down-text')}
              label={isTrader ? t('recalled') : `${t('recalled')} · ${t('yourPart')}`}
              value={formatSigned(-own.recalled)}
            />
          )}
        </div>
      </ZCardBody>
    </ZCard>
  );
}
