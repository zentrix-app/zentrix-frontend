import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';

interface NetworkTreeEmptyProps {
  copy: string;
  query: string;
  onClear: () => void;
}

export function NetworkTreeEmpty({ copy, query, onClear }: NetworkTreeEmptyProps) {
  const t = useTranslations('network');
  return (
    <div className='border-z-line2 mt-4 flex flex-col items-center gap-2 rounded-2xl border border-dashed px-4 py-10 text-center'>
      <span className='text-z-muted'>
        <Icons.zSearch size={22} />
      </span>
      <span className='text-[13px] font-semibold'>{t('tree.emptyTitle')}</span>
      <span className='text-z-muted text-[12px]'>
        {t(`${copy}.emptyDescription`, { query: query.trim() })}
      </span>
      <ZButton size='sm' className='mt-1' onClick={onClear}>
        <Icons.close size={14} />
        {t('tree.clearSearch')}
      </ZButton>
    </div>
  );
}
