'use client';

import { useTranslations } from 'next-intl';
import { ZCard, ZCardBody, ZCardHeader } from '@/components/zentrix/primitives';
import type { ActionPlaybookItem } from '../types';
import { InsightTile } from './insight-tile';

interface ActionPlaybookCardProps {
  items: ActionPlaybookItem[];
  onAskAi: (prompt: string, branchId?: string) => void;
}

export function ActionPlaybookCard({ items, onAskAi }: ActionPlaybookCardProps) {
  const t = useTranslations('cashflowAgent');

  if (items.length === 0) return null;

  return (
    <ZCard span={12} aria-label={t('actions.title')}>
      <ZCardHeader title={t('actions.title')} />
      <ZCardBody className='grid grid-cols-1 gap-3 pt-3 md:grid-cols-2'>
        {items.map((item) => {
          const title = item.customTitle ?? t(item.titleKey, item.params);
          return (
            <InsightTile
              key={item.id}
              severity={item.severity}
              title={title}
              summary={item.customSummary ?? t(item.summaryKey, item.params)}
              href={item.href}
              linkLabel={t('actions.open')}
              onAskAi={() => onAskAi(t('actions.askPrompt', { topic: title }), item.branchId)}
            />
          );
        })}
      </ZCardBody>
    </ZCard>
  );
}
