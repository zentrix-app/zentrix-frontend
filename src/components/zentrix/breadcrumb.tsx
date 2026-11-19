import * as React from 'react';
import Link from 'next/link';
import { Icons } from '@/components/icons';

export interface ZBreadcrumbItem {
  label: React.ReactNode;
  href?: string;
}

export interface ZBreadcrumbProps {
  items: ZBreadcrumbItem[];
  ariaLabel: string;
}

export function ZBreadcrumb({ items, ariaLabel }: ZBreadcrumbProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className='text-z-muted mb-2 flex flex-wrap items-center gap-1.5 text-[13px]'
    >
      {items.map((item, i) => (
        <React.Fragment key={i}>
          {i > 0 && <Icons.zChevronRight size={12} />}
          {item.href ? (
            <Link href={item.href} className='text-z-primary-text hover:text-z-fg'>
              {item.label}
            </Link>
          ) : (
            <span className='text-z-text2'>{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
