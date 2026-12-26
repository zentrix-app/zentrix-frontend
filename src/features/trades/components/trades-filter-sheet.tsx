'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { ZButton } from '@/components/zentrix/primitives';
import { TradeTypeFilterEnum } from '../types';
import {
  TradesLedgerFilterControls,
  type TradesLedgerFilterControlsProps
} from './trades-ledger-filter-controls';

interface TradesFilterSheetProps extends TradesLedgerFilterControlsProps {
  resultCount: number;
  onReset: () => void;
}

/** Phone-only sheet; changes apply immediately, the footer just closes it. */
export function TradesFilterSheet({ resultCount, onReset, ...controls }: TradesFilterSheetProps) {
  const t = useTranslations('trade.list');
  const { traderId, agentId, account, type } = controls.filters;
  const activeCount = [traderId, agentId, account, type !== TradeTypeFilterEnum.ALL].filter(
    Boolean
  ).length;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <ZButton className='h-11 shrink-0 min-[701px]:hidden'>
          <Icons.adjustments size={16} />
          {activeCount > 0 ? t('filterButtonCount', { count: activeCount }) : t('filterButton')}
        </ZButton>
      </DialogTrigger>
      <DialogContent className='bg-z-surface border-z-line2'>
        <DialogHeader className='text-left'>
          <DialogTitle>{t('filterButton')}</DialogTitle>
          <DialogDescription>{t('filterSheetHint')}</DialogDescription>
        </DialogHeader>
        <div className='flex flex-col items-start gap-3'>
          <TradesLedgerFilterControls {...controls} triggerClassName='h-11 w-full' />
        </div>
        <div className='flex gap-2.5'>
          <ZButton size='lg' className='flex-1' disabled={activeCount === 0} onClick={onReset}>
            {t('resetFilters')}
          </ZButton>
          <DialogClose asChild>
            <ZButton variant='primary' size='lg' className='flex-1'>
              {t('showResults', { count: resultCount })}
            </ZButton>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
