'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ZCard, ZCardBody } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import type { R2HistoryEntry } from '../types';
import { R1History } from './r1-history';
import { R2DealPanel } from './r2-deal-panel';

export enum BranchR2Tab {
  DEAL = 'deal',
  HISTORY = 'history'
}

const VALID_TABS = new Set<string>(Object.values(BranchR2Tab));

const TAB_TRIGGER_CLASS =
  'text-z-muted hover:text-z-fg data-[state=active]:bg-z-surface2 data-[state=active]:text-z-fg h-8 pointer-coarse:h-9 cursor-pointer rounded-[9px] border-0 bg-transparent px-3 text-[13px] font-medium whitespace-nowrap transition-colors data-[state=active]:font-semibold data-[state=active]:shadow-none';

const TAB_PANEL_CLASS =
  'col-start-1 row-start-1 data-[state=inactive]:invisible data-[state=inactive]:pointer-events-none data-[state=inactive]:select-none';

interface BranchR2CardProps {
  // Null when no R2 deal is set yet
  rate: number | null;
  draft: number | null;
  presets: number[];
  traderCount: number;
  history: R2HistoryEntry[] | null;
  onSave: (rate: number) => Promise<void>;
}

/** Single-card 2-tab wrapper for R2 share configuration and its change history. */
export function BranchR2Card({
  rate,
  draft,
  presets,
  traderCount,
  history,
  onSave
}: BranchR2CardProps) {
  const t = useTranslations('network.branch.r2');
  const [activeTab, setActiveTab] = React.useState<BranchR2Tab>(BranchR2Tab.DEAL);

  const isDealActive = activeTab === BranchR2Tab.DEAL;
  const isHistoryActive = activeTab === BranchR2Tab.HISTORY;

  function handleTabChange(next: string): void {
    if (VALID_TABS.has(next)) {
      setActiveTab(next as BranchR2Tab);
    }
  }

  return (
    <ZCard aria-label={t('label')}>
      <ZCardBody className='p-6 max-[700px]:p-4'>
        <Tabs value={activeTab} onValueChange={handleTabChange} className='gap-[18px]'>
          <TabsList
            aria-label={t('tabsAria')}
            className='border-z-line bg-z-surface grid h-auto w-full grid-cols-2 gap-0.5 rounded-xl border p-1'
          >
            <TabsTrigger value={BranchR2Tab.DEAL} className={TAB_TRIGGER_CLASS}>
              {t('tabDeal')}
            </TabsTrigger>
            <TabsTrigger value={BranchR2Tab.HISTORY} className={TAB_TRIGGER_CLASS}>
              <span>{t('tabHistory')}</span>
              {history !== null && history.length > 0 && (
                <span className='bg-z-sunken text-z-muted num ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold'>
                  {history.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Single-cell grid keeps both panels mounted (preserving draft) and locks card height to the taller tab */}
          <div className='grid'>
            <TabsContent
              value={BranchR2Tab.DEAL}
              forceMount
              aria-hidden={!isDealActive || undefined}
              inert={!isDealActive}
              tabIndex={isDealActive ? 0 : -1}
              className={cn(TAB_PANEL_CLASS, 'flex flex-col gap-[18px]')}
            >
              <R2DealPanel
                rate={rate}
                draft={draft}
                presets={presets}
                traderCount={traderCount}
                onSave={onSave}
              />
            </TabsContent>

            <TabsContent
              value={BranchR2Tab.HISTORY}
              forceMount
              aria-hidden={!isHistoryActive || undefined}
              inert={!isHistoryActive}
              tabIndex={isHistoryActive ? 0 : -1}
              className={TAB_PANEL_CLASS}
            >
              <R1History entries={history} hideTitle />
            </TabsContent>
          </div>
        </Tabs>
      </ZCardBody>
    </ZCard>
  );
}
