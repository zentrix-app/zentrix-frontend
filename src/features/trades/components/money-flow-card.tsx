'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ZCard, ZCardBody, ZSegmented } from '@/components/zentrix/primitives';
import { MotionSwap } from '@/components/zentrix/motion';

type FlowView = 'diagram' | 'table';

interface MoneyFlowCardProps {
  diagram: React.ReactNode;
  table: React.ReactNode;
}

// Diagram view shows the sankey with the breakdown table under it; table view shows the table only
export function MoneyFlowCard({ diagram, table }: MoneyFlowCardProps) {
  const t = useTranslations('trade.flow');
  const [view, setView] = React.useState<FlowView>('diagram');

  return (
    <ZCard span={8} aria-label={t('title')}>
      <div className='flex flex-wrap items-center justify-between gap-3 px-6 pt-5 max-[700px]:px-4 max-[700px]:pt-4'>
        <div>
          <h2 className='m-0 text-[15px] font-semibold'>{t('title')}</h2>
          <div className='text-z-muted mt-0.5 text-[11px]'>{t('subtitle')}</div>
        </div>
        <ZSegmented
          value={view}
          onValueChange={setView}
          ariaLabel={t('viewMode')}
          options={[
            { value: 'diagram', label: t('viewDiagram') },
            { value: 'table', label: t('viewTable') }
          ]}
        />
      </div>
      <MotionSwap swapKey={view}>
        {view === 'diagram' ? (
          <>
            <ZCardBody className='pt-5'>{diagram}</ZCardBody>
            <div className='bg-z-line-soft h-px' />
            {table}
          </>
        ) : (
          <div className='pt-4'>{table}</div>
        )}
      </MotionSwap>
    </ZCard>
  );
}
