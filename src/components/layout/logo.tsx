import Image from 'next/image';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <div className={cn('flex items-center justify-center w-full py-0.5', className)}>
      <Image
        src='/assets/logo.svg'
        alt='Zentrix Logo'
        width={145}
        height={26}
        priority
        className='h-[25px] sm:h-[27px] w-auto object-contain group-data-[collapsible=icon]:hidden select-none'
      />
      <Image
        src='/assets/icon.png'
        alt='Zentrix Icon'
        width={28}
        height={28}
        priority
        className='size-7 object-contain hidden group-data-[collapsible=icon]:block select-none'
      />
    </div>
  );
}
