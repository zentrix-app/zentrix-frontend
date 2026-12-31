import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZIconTile } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';

enum FlowStep {
  TRADE = 'trade',
  REBATE = 'rebate',
  PAYOUT = 'payout'
}

const FLOW_STEPS = [
  { id: FlowStep.TRADE, icon: Icons.zTrades, tone: 'neu', placement: '' },
  {
    id: FlowStep.REBATE,
    icon: Icons.zNetwork,
    tone: 'neu',
    placement: 'ml-10 xl:ml-16 delay-200'
  },
  {
    id: FlowStep.PAYOUT,
    icon: Icons.zWallet,
    tone: 'pri',
    placement: 'ml-20 xl:ml-32 delay-400'
  }
] as const;

// Runs from the bottom edge of the previous card to the middle of this one
const ELBOW =
  'before:border-z-line2 before:absolute before:-top-6 before:right-full before:h-[calc(50%+1.5rem)] before:w-5 before:rounded-bl-xl before:border-b before:border-l xl:before:w-8';

const STEP_ENTRANCE =
  'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-4 motion-safe:fill-mode-backwards motion-safe:duration-500';

/** Descending cards for wide screens: exchange, then rebate, then wallet. */
export function MoneyFlowCards({ className }: { className?: string }) {
  const t = useTranslations('auth.flow');

  return (
    <ol className={cn('flex flex-col gap-6', className)}>
      {FLOW_STEPS.map(({ id, icon: StepIcon, tone, placement }, index) => (
        <li
          key={id}
          className={cn('relative max-w-sm', STEP_ENTRANCE, placement, index > 0 && ELBOW)}
        >
          <div className='bg-z-surface border-z-card-line shadow-z-elev flex items-start gap-4 rounded-2xl border p-5'>
            <ZIconTile tone={tone}>
              <StepIcon size={18} />
            </ZIconTile>
            <div className='min-w-0'>
              <h3 className='text-[15px] font-semibold'>{t(`${id}.title`)}</h3>
              <p className='text-z-muted mt-1 text-[13px] leading-relaxed text-pretty'>
                {t(`${id}.desc`)}
              </p>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** One-row version for screens without the side panel. */
export function MoneyFlowStrip({ className }: { className?: string }) {
  const t = useTranslations('auth.flow');

  return (
    <ol className={cn('grid grid-cols-3', className)}>
      {FLOW_STEPS.map(({ id, icon: StepIcon, tone }, index) => (
        <li
          key={id}
          className={cn(
            'relative flex flex-col items-center gap-2.5 px-1 text-center',
            index > 0 &&
              'before:bg-z-line2 before:absolute before:top-[18px] before:right-[calc(50%+1.625rem)] before:left-[calc(-50%+1.625rem)] before:h-px'
          )}
        >
          <ZIconTile tone={tone}>
            <StepIcon size={18} />
          </ZIconTile>
          <span className='text-z-text2 text-xs leading-snug font-medium text-balance'>
            {t(`${id}.title`)}
          </span>
        </li>
      ))}
    </ol>
  );
}
