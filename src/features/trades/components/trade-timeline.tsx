import * as React from 'react';
import { getFormatter, getTranslations } from 'next-intl/server';
import { ZCard, ZCardBody, ZCardHeader, ZIconTile } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import type { TradeView } from '../types';
import { buildTimelineItems, type TimelineItem } from './trade-timeline-items';

interface TradeTimelineProps {
  trade: TradeView;
}

interface TimelineStepProps {
  item: TimelineItem;
  isLast: boolean;
}

function TimelineStep({ item, isLast }: TimelineStepProps) {
  return (
    <div className={cn('relative flex gap-3.5', isLast ? 'pb-0' : 'pb-5')}>
      {!isLast && <span className='border-z-line absolute top-8 bottom-0 left-[15.5px] border-l' />}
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
}

export async function TradeTimeline({ trade }: TradeTimelineProps) {
  const t = await getTranslations('trade');
  const format = await getFormatter();
  const items = buildTimelineItems(trade, {
    t,
    formatList: (names) => format.list(names, { type: 'conjunction' })
  });

  return (
    <ZCard aria-label={t('timeline.title')}>
      <ZCardHeader title={t('timeline.title')} />
      <ZCardBody>
        {items.map((item, i) => (
          <TimelineStep key={item.key} item={item} isLast={i === items.length - 1} />
        ))}
      </ZCardBody>
    </ZCard>
  );
}
