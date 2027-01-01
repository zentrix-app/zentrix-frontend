import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { useBrokerName } from '@/hooks/use-broker-name';
import { ZIconTile } from '@/components/zentrix/primitives';

interface UnlinkedBannerProps {
  count: number;
}

export function UnlinkedBanner({ count }: UnlinkedBannerProps) {
  const t = useTranslations('network.unlinked');
  const brokerName = useBrokerName();

  return (
    <div className='border-z-warn bg-z-warn-soft mt-4 flex items-center gap-3 rounded-2xl border border-dashed px-4 py-3.5'>
      <ZIconTile tone='warn' className='bg-transparent'>
        <Icons.zLink size={18} />
      </ZIconTile>
      <span className='min-w-0 flex-1'>
        <span className='block font-semibold'>{t('title', { count })}</span>
        <span className='text-z-text2 mt-0.5 block text-[11px] max-[700px]:text-[12px]'>
          {t('description', { exchange: brokerName })}
        </span>
      </span>
    </div>
  );
}
