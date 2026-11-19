import * as React from 'react';
import { getFormatter, getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import {
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZIconTile,
  type ZTone
} from '@/components/zentrix/primitives';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { TradeView } from '../api/types';
import { formatTradeDateTime } from '../lib/format';

interface TradeTimelineProps {
  trade: TradeView;
}

interface TimelineItem {
  key: string;
  tone: ZTone;
  icon: React.ReactNode;
  title: string;
  detail: string;
  reference?: string;
}

export async function TradeTimeline({ trade }: TradeTimelineProps) {
  const t = await getTranslations('trade');
  const format = await getFormatter();
  const iconProps = { size: 15 };
  const statementTime = formatTradeDateTime(trade.statementAt, false);

  // Each scope only mentions amounts and rates the viewer is allowed to see
  function statementDetail(): string {
    switch (trade.scope) {
      case 'exchange':
        return t('timeline.statementDetail', {
          time: statementTime,
          amount: formatSigned(trade.commission),
          currency: trade.currency,
          r1: formatPercent(trade.splitRates.r1),
          r2: formatPercent(trade.splitRates.r2)
        });
      case 'branch':
        return t('timeline.statementDetailBranch', {
          time: statementTime,
          amount: formatSigned(trade.branchAmount),
          currency: trade.currency,
          r2: formatPercent(trade.traderRate)
        });
      case 'own':
        return t('timeline.statementDetailOwn', {
          time: statementTime,
          amount: formatSigned(trade.rebate),
          currency: trade.currency
        });
    }
  }

  const clawbackDetailKey = {
    exchange: 'timeline.clawbackDetail',
    branch: 'timeline.clawbackDetailBranch',
    own: 'timeline.clawbackDetailOwn'
  } as const;
  const notifiedNames =
    trade.scope === 'own'
      ? [t('you')]
      : trade.recipients.map((r) => (r.role === 'self' ? t('you') : r.name));

  const items: TimelineItem[] = [
    {
      key: 'closed',
      tone: 'up',
      icon: <Icons.zCheck {...iconProps} />,
      title: t('timeline.closedTitle'),
      detail: t('timeline.closedDetail', {
        time: formatTradeDateTime(trade.closedAt, false),
        symbol: trade.symbol,
        volume: formatAmount(trade.volume),
        account: trade.mt5Account
      })
    },
    {
      key: 'statement',
      tone: 'pri',
      icon: <Icons.zLayers {...iconProps} />,
      title: t('timeline.statementTitle'),
      detail: statementDetail()
    }
  ];

  if (trade.clawback) {
    items.push({
      key: 'clawback',
      tone: 'down',
      icon: <Icons.zUndo {...iconProps} />,
      title: t('timeline.clawbackTitle', { rate: trade.clawback.ratePercent }),
      detail: t(clawbackDetailKey[trade.scope], {
        time: formatTradeDateTime(trade.clawback.at, false),
        amount: formatSigned(-trade.clawback.amount),
        currency: trade.currency,
        reason: t(`reasons.${trade.clawback.reason}`)
      }),
      reference: trade.clawback.reference
    });
  }

  items.push({
    key: 'notified',
    tone: 'neu',
    icon: <Icons.zBell {...iconProps} />,
    title:
      trade.scope === 'own'
        ? t('timeline.notifiedTitleOwn')
        : t('timeline.notifiedTitle', { count: notifiedNames.length }),
    detail: t('timeline.notifiedDetail', {
      names: format.list(notifiedNames, { type: 'conjunction' })
    })
  });

  return (
    <ZCard aria-label={t('timeline.title')}>
      <ZCardHeader title={t('timeline.title')} />
      <ZCardBody>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <div key={item.key} className={cn('relative flex gap-3.5', last ? 'pb-0' : 'pb-5')}>
              {!last && (
                <span className='border-z-line absolute top-8 bottom-0 left-[15.5px] border-l' />
              )}
              <ZIconTile tone={item.tone} size='sm' className='relative z-[1] rounded-full'>
                {item.icon}
              </ZIconTile>
              <div className='min-w-0 flex-1 pt-1'>
                <div className='text-[13px] font-semibold'>{item.title}</div>
                <div className='text-z-muted text-[11px]'>{item.detail}</div>
                {item.reference && (
                  <div className='text-z-muted mt-1 font-mono text-[12.5px]'>{item.reference}</div>
                )}
              </div>
            </div>
          );
        })}
      </ZCardBody>
    </ZCard>
  );
}
