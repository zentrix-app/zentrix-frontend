'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { PROFIT_SHARE } from '../constants';

interface ProfitShareEditorProps {
  activeNodeId: string;
  memberName: string;
}

const STEP_BUTTON_CLASS =
  'size-7 rounded-lg bg-background border border-border/60 hover:bg-muted text-foreground flex items-center justify-center transition-all';

/** F0-only control to tune the profit share given to the selected F1 agent (UI-only for now). */
export function ProfitShareEditor({ activeNodeId, memberName }: ProfitShareEditorProps) {
  const t = useTranslations('exchange.leftMetrics');
  const [profitShare, setProfitShare] = useState<number>(PROFIT_SHARE.DEFAULT_PERCENT);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setProfitShare(
      PROFIT_SHARE.PERCENT_BY_NODE_ID.get(activeNodeId) ?? PROFIT_SHARE.DEFAULT_PERCENT
    );
  }, [activeNodeId]);

  const adjust = (delta: number): void =>
    setProfitShare((prev) =>
      Math.min(PROFIT_SHARE.MAX_PERCENT, Math.max(PROFIT_SHARE.MIN_PERCENT, prev + delta))
    );

  const save = (): void => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      toast.success(t('shareUpdatedToast', { name: memberName, share: profitShare }));
    }, PROFIT_SHARE.SAVE_DELAY_MS);
  };

  return (
    <div className='mt-5 pt-4 border-t border-border/10 space-y-2 relative z-10 animate-in fade-in slide-in-from-top-1 duration-200'>
      <span className='text-[10px] text-muted-foreground/60 uppercase font-black tracking-wider block'>
        {t('f1ShareConfig')}
      </span>
      <div className='flex items-center justify-between p-2 rounded-xl bg-muted/10 border border-border/30 hover:bg-muted/15 transition-all duration-200'>
        <span className='text-xs font-bold text-foreground font-sans'>{t('profitShareLabel')}</span>

        <div className='flex items-center gap-2'>
          <button
            type='button'
            onClick={() => adjust(-PROFIT_SHARE.STEP_PERCENT)}
            className={STEP_BUTTON_CLASS}
          >
            <Icons.minus className='size-3.5' />
          </button>

          <div className='flex items-center justify-center font-mono font-black text-xs text-primary w-10'>
            {profitShare}%
          </div>

          <button
            type='button'
            onClick={() => adjust(PROFIT_SHARE.STEP_PERCENT)}
            className={STEP_BUTTON_CLASS}
          >
            <Icons.add className='size-3.5' />
          </button>

          <button
            type='button'
            onClick={save}
            disabled={isSaving}
            className='h-7 px-2.5 ml-1.5 rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-50 text-primary-foreground font-bold text-[10px] flex items-center justify-center gap-1 transition-all shrink-0'
          >
            {isSaving ? (
              <Icons.spinner className='size-3 animate-spin' />
            ) : (
              <Icons.check className='size-3' />
            )}
            {t('saveBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
