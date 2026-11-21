'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCurrentTenant } from '@/hooks/use-current-tenant';
import { cn } from '@/lib/utils';

export interface LogoProps {
  className?: string;
  href?: string;
  priority?: boolean;
}

export function Logo({ className, href, priority = true }: LogoProps) {
  const tenant = useCurrentTenant();
  const logoSrc = tenant.brand.logo.light || '/assets/logo.svg';
  const logoAlt = tenant.brand.logo.alt || `${tenant.brand.name} Logo`;
  const iconSrc = tenant.brand.favicon || '/assets/icon.png';

  const content = (
    <>
      <Image
        src={logoSrc}
        alt={logoAlt}
        width={tenant.brand.logo.width || 120}
        height={tenant.brand.logo.height || 32}
        className='group-data-[collapsible=icon]:hidden h-7 w-auto object-contain'
        priority={priority}
      />
      <Image
        src={iconSrc}
        alt={`${tenant.brand.name} Icon`}
        width={32}
        height={32}
        className='hidden group-data-[collapsible=icon]:block size-8 shrink-0 object-contain'
      />
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={logoAlt}
        className={cn(
          'inline-flex items-center transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md',
          className
        )}
      >
        {content}
      </Link>
    );
  }

  return <div className={cn('flex items-center', className)}>{content}</div>;
}
