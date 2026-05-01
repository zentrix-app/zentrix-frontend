'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';

const tabs = [
  { href: '/dashboard/flow', label: 'Flow' },
  { href: '/dashboard/volume', label: 'Volume' },
  { href: '/dashboard/admin', label: 'Admin' },
  { href: '/dashboard/balances', label: 'Balances' },
];

export function TabNav() {
  const pathname = usePathname();

  return (
    <div className="flex gap-2 border-b pb-2">
      {tabs.map((tab) => {
        const isActive = pathname === tab.href || (tab.href === '/dashboard/flow' && pathname === '/dashboard');
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              buttonVariants({ variant: 'ghost' }),
              isActive ? 'bg-muted text-foreground' : 'text-muted-foreground',
              'px-4'
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}