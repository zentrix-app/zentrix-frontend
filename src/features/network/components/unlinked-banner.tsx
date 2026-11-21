import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { useCurrentTenant } from '@/hooks/use-current-tenant';
import { ZButton, ZIconTile } from '@/components/zentrix/primitives';

interface UnlinkedBannerProps {
  count: number;
}

export function UnlinkedBanner({ count }: UnlinkedBannerProps) {
  const t = useTranslations('network.unlinked');
  const tenant = useCurrentTenant();

  return (
    <div className='border-z-warn bg-z-warn-soft mt-4 flex items-center gap-3 rounded-2xl border border-dashed px-4 py-3.5'>
      <ZIconTile tone='warn' className='bg-transparent'>
        <Icons.zLink size={18} />
      </ZIconTile>
      <span className='min-w-0 flex-1'>
        <span className='block font-semibold'>{t('title', { count })}</span>
        <span className='text-z-text2 text-[11px]'>
          {t('description', { exchange: tenant.exchange.name })}
        </span>
      </span>
      <ZButton size='sm' onClick={() => toast.success(t('reminded', { count }))}>
        {t('remind')}
      </ZButton>
    </div>
  );
}
