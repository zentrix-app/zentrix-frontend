'use client';

import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useCurrentTenant } from '@/hooks/use-current-tenant';

interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  const tenant = useCurrentTenant();
  const logoSrc = tenant.brand.logo.light || '/assets/logo.svg';
  const logoAlt = tenant.brand.logo.alt || `${tenant.brand.name} Logo`;

  return (
    <div className={cn('flex items-center', className)}>
      <Image
        src={logoSrc}
        alt={logoAlt}
        width={tenant.brand.logo.width || 120}
        height={tenant.brand.logo.height || 32}
        className='group-data-[collapsible=icon]:hidden'
        priority
      />
      <Image
        src='/assets/icon.png'
        alt={`${tenant.brand.name} Icon`}
        width={32}
        height={32}
        className='hidden group-data-[collapsible=icon]:block'
      />
    </div>
  );
}
