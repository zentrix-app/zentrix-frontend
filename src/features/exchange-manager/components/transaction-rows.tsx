import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { cn, formatCurrency } from '@/lib/utils';
import { formatAmount } from '@/lib/format-number';
import { LIVE_TRANSACTION_PREFIX, TRANSACTION_SKELETON_ROWS } from '../constants';
import type { Transaction } from '../types';

const SKELETON_CELLS = [
  { cell: 'max-[700px]:hidden py-3 px-3.5', bar: 'w-16' },
  { cell: 'py-3 px-3.5', bar: 'w-24' },
  { cell: 'max-[700px]:hidden py-3 px-3.5 text-right', bar: 'w-20 ml-auto' },
  { cell: 'py-3 px-3.5 text-right', bar: 'w-16 ml-auto' },
  { cell: 'py-3 px-3.5 text-center', bar: 'w-16 mx-auto' }
] as const;

export const TRANSACTION_COLUMN_COUNT = SKELETON_CELLS.length;

export function TransactionSkeletonRows() {
  return (
    <>
      {Array.from({ length: TRANSACTION_SKELETON_ROWS }, (_, row) => (
        <tr key={row} className='animate-pulse'>
          {SKELETON_CELLS.map(({ cell, bar }) => (
            <td key={bar} className={cell}>
              <div className={cn('h-3.5 bg-muted/30 rounded', bar)} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

interface TransactionEmptyRowProps {
  title: string;
  description: string;
}

export function TransactionEmptyRow({ title, description }: TransactionEmptyRowProps) {
  return (
    <tr>
      <td colSpan={TRANSACTION_COLUMN_COUNT} className='py-12 text-center text-muted-foreground'>
        <div className='flex flex-col items-center justify-center space-y-2.5'>
          <div className='size-10 rounded-full bg-muted/30 flex items-center justify-center border border-border/50 text-muted-foreground/60'>
            <Icons.info className='size-5' />
          </div>
          <span className='font-bold text-xs'>{title}</span>
          <p className='text-[10px] max-w-xs text-center leading-normal text-muted-foreground/70'>
            {description}
          </p>
        </div>
      </td>
    </tr>
  );
}

export function TransactionRow({ tx }: { tx: Transaction }) {
  const t = useTranslations('common');
  const tExchange = useTranslations('exchange');
  const isLive = tx.id.startsWith(LIVE_TRANSACTION_PREFIX);

  return (
    <tr
      className={cn(
        'transition-colors duration-150 group',
        isLive
          ? 'bg-primary/10 hover:bg-primary/15 animate-in fade-in slide-in-from-top-1 duration-300'
          : 'hover:bg-muted/10'
      )}
    >
      <td className='max-[700px]:hidden py-2.5 px-3.5 font-mono font-bold text-muted-foreground group-hover:text-foreground transition-colors whitespace-nowrap'>
        <div className='flex items-center gap-1.5'>
          {isLive && (
            <span className='px-1 py-0.2 rounded bg-primary/20 text-primary text-[8px] font-black uppercase shrink-0'>
              {t('new')}
            </span>
          )}
          <span>{tx.id}</span>
        </div>
      </td>
      <td
        className='py-2.5 px-3.5 font-bold text-foreground whitespace-nowrap truncate max-w-[140px]'
        title={tx.userLabel}
      >
        {tx.userLabel}
        <div className='text-muted-foreground mt-0.5 truncate font-mono text-[11px] min-[701px]:hidden'>
          {tx.id}
        </div>
      </td>
      <td className='max-[700px]:hidden py-2.5 px-3.5 text-right font-mono font-bold text-foreground whitespace-nowrap'>
        {formatAmount(tx.volume)}
      </td>
      <td className='py-2.5 px-3.5 text-right font-mono font-black text-primary whitespace-nowrap'>
        {formatCurrency(tx.rebate)}
        <div className='text-muted-foreground mt-0.5 text-[11px] font-medium min-[701px]:hidden'>
          {tExchange('lots', { lots: formatAmount(tx.volume) })}
        </div>
      </td>
      <td className='py-2.5 px-3.5 text-center font-mono text-[11px] font-bold text-muted-foreground whitespace-nowrap'>
        {tx.createdAt}
      </td>
    </tr>
  );
}
