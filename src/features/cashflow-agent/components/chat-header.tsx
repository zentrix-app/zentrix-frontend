import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZIconTile } from '@/components/zentrix/primitives';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

interface ChatHeaderProps {
  selectedBranchName?: string;
  canReset: boolean;
  onClearBranch: () => void;
  onReset: () => void;
}

export function ChatHeader({
  selectedBranchName,
  canReset,
  onClearBranch,
  onReset
}: ChatHeaderProps) {
  const t = useTranslations('cashflowAgent');
  return (
    <div className='border-z-line-soft flex flex-wrap items-center justify-between gap-2 border-b py-4 pr-12 pl-5'>
      <div className='inline-flex items-center gap-2.5'>
        <ZIconTile tone='info' size='sm'>
          <Icons.zAiAgent size={16} />
        </ZIconTile>
        <span className='text-[15px] font-semibold'>{t('chat.title')}</span>
      </div>
      <div className='flex items-center gap-2'>
        {selectedBranchName && (
          <button
            type='button'
            onClick={onClearBranch}
            className={cn(
              TOUCH_TARGET,
              'border-z-primary-line bg-z-primary-softer text-z-primary-text inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium'
            )}
          >
            <span className='max-w-[120px] truncate'>
              {t('chat.branchFocus', { name: selectedBranchName })}
            </span>
            <Icons.close size={12} />
          </button>
        )}
        {canReset && (
          <button
            type='button'
            onClick={onReset}
            aria-label={t('chat.reset')}
            className={cn(
              TOUCH_TARGET,
              'border-z-line bg-z-sunken text-z-muted hover:text-z-fg inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[11.5px] font-medium'
            )}
          >
            <Icons.zUndo size={12} />
            {t('chat.reset')}
          </button>
        )}
      </div>
    </div>
  );
}
