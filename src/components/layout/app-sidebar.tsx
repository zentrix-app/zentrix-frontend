'use client';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar
} from '@/components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { UserAvatarProfile } from '@/components/user-avatar-profile';
import { navGroups, type NavItem } from '@/config/nav-config';
import { useClerk, useUser } from '@clerk/nextjs';
import { useFilteredNavGroups } from '@/hooks/use-nav';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '../icons';
import { Logo } from './logo';
import { cn } from '@/lib/utils';

export default function AppSidebar() {
  const pathname = usePathname();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { state, isMobile } = useSidebar();
  const isCollapsed = state === 'collapsed' && !isMobile;

  const filteredGroups = useFilteredNavGroups(navGroups);
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');

  // Submenu open state for expanded mode
  const [openSubmenus, setOpenSubmenus] = React.useState<Record<string, boolean>>({
    '/dashboard/exchange-manager': true
  });

  const toggleSubmenu = (url: string) => {
    setOpenSubmenus((prev) => ({
      ...prev,
      [url]: !prev[url]
    }));
  };

  const getTitle = (item: NavItem) => {
    if (item.titleKey) {
      try {
        return tNav(item.titleKey as unknown as Parameters<typeof tNav>[0]);
      } catch {
        return item.title;
      }
    }
    return item.title;
  };

  return (
    <Sidebar collapsible='icon' className='border-r border-border/40 bg-sidebar'>
      {/* Header with Centered Large Logo */}
      <SidebarHeader className='py-4 px-3 group-data-[collapsible=icon]:p-2 border-b border-border/20 flex items-center justify-center'>
        <div className='flex w-full items-center justify-center'>
          <Logo />
        </div>
      </SidebarHeader>

      {/* Main Navigation List - High Legibility & Prominent Sizing */}
      <SidebarContent className='overflow-x-hidden p-3.5 group-data-[collapsible=icon]:p-1.5'>
        {filteredGroups.map((group, groupIndex) => (
          <div key={`${group.label}-${groupIndex}`} className='w-full'>
            <ul
              role='list'
              className='flex flex-1 flex-col gap-y-2 w-full group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-y-1.5'
            >
              {group.items.map((item) => {
                const IconComponent = item.icon ? Icons[item.icon] : Icons.logo;
                const title = getTitle(item);
                const hasSubItems = item.items && item.items.length > 0;
                const isSubmenuOpen = openSubmenus[item.url] ?? true;

                const isParentActive =
                  pathname === item.url ||
                  (item.url !== '/dashboard' &&
                    item.url !== '/dashboard/overview' &&
                    pathname.startsWith(item.url));

                // ---------------- 1. Item WITH Sub-items (Dropdown / Collapsible) ----------------
                if (hasSubItems) {
                  return (
                    <li key={item.url + item.title} className='w-full'>
                      {/* Expanded View: Collapsible Accordion Button + Sub-list */}
                      <div className='group-data-[collapsible=icon]:hidden w-full'>
                        <button
                          type='button'
                          onClick={() => toggleSubmenu(item.url)}
                          className={cn(
                            'group relative flex w-full items-center rounded-xl transition-all duration-200 select-none outline-none',
                            'px-4 py-3.5 text-[15px] sm:text-base font-semibold gap-x-3.5',
                            isParentActive
                              ? 'bg-primary/10 text-primary font-bold shadow-xs'
                              : 'text-gray-400 hover:bg-white/5 hover:text-white'
                          )}
                        >
                          {/* Active Indicator Bar on Left */}
                          {isParentActive && (
                            <span className='absolute left-0 top-1/2 -translate-y-1/2 h-8 w-1.5 rounded-r-full bg-primary' />
                          )}

                          {/* Icon */}
                          <IconComponent
                            className={cn(
                              'size-5 shrink-0 transition-colors',
                              isParentActive
                                ? 'text-primary'
                                : 'text-gray-400 group-hover:text-white'
                            )}
                          />

                          {/* Title Text */}
                          <span className='truncate leading-none text-left flex-1'>{title}</span>

                          {/* Dropdown Chevron Down */}
                          <Icons.chevronDown
                            className={cn(
                              'ml-auto size-4 shrink-0 text-muted-foreground/70 transition-transform duration-200',
                              isSubmenuOpen ? 'rotate-180 text-foreground' : ''
                            )}
                          />
                        </button>

                        {/* Collapsible Submenu Items */}
                        {isSubmenuOpen && (
                          <ul className='mt-1 pl-4 pr-1 space-y-1 w-full animate-in fade-in slide-in-from-top-1 duration-200'>
                            {item.items?.map((subItem) => {
                              const subTitle = getTitle(subItem);
                              const isSubActive = pathname === subItem.url;
                              const SubIcon = subItem.icon ? Icons[subItem.icon] : undefined;

                              return (
                                <li key={subItem.url + subItem.title}>
                                  <Link
                                    href={subItem.url}
                                    className={cn(
                                      'flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all select-none',
                                      isSubActive
                                        ? 'bg-primary/15 text-primary font-bold shadow-xs'
                                        : 'text-gray-400 hover:bg-white/5 hover:text-white'
                                    )}
                                  >
                                    {SubIcon ? (
                                      <SubIcon className='size-4 shrink-0 text-muted-foreground' />
                                    ) : (
                                      <span className='size-1.5 rounded-full bg-muted-foreground/60' />
                                    )}
                                    <span className='truncate'>{subTitle}</span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>

                      {/* Collapsible Icon View: DropdownMenu */}
                      <div className='hidden group-data-[collapsible=icon]:block'>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type='button'
                              className={cn(
                                'group relative flex size-10 items-center justify-center rounded-xl p-0 mx-auto transition-all duration-200 outline-none',
                                isParentActive
                                  ? 'bg-primary/10 text-primary font-bold shadow-xs'
                                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
                              )}
                              title={title}
                            >
                              <IconComponent
                                className={cn(
                                  'size-5 shrink-0 transition-colors',
                                  isParentActive
                                    ? 'text-primary'
                                    : 'text-gray-400 group-hover:text-white'
                                )}
                              />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            side='right'
                            align='start'
                            sideOffset={8}
                            className='w-48 rounded-xl p-1.5 shadow-2xl border-border/60'
                          >
                            <DropdownMenuLabel className='px-2 py-1 text-xs font-black text-foreground border-b border-border/20 mb-1'>
                              {title}
                            </DropdownMenuLabel>
                            {item.items?.map((subItem) => {
                              const subTitle = getTitle(subItem);
                              return (
                                <DropdownMenuItem
                                  key={subItem.url}
                                  asChild
                                  className='rounded-lg text-xs font-bold cursor-pointer'
                                >
                                  <Link href={subItem.url} className='flex items-center gap-2'>
                                    {subItem.icon && (
                                      <Icons.chevronRight className='size-3.5 text-muted-foreground' />
                                    )}
                                    <span>{subTitle}</span>
                                  </Link>
                                </DropdownMenuItem>
                              );
                            })}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </li>
                  );
                }

                // ---------------- 2. Single Standard Nav Item ----------------
                const linkContent = (
                  <Link
                    href={item.url}
                    className={cn(
                      'group relative flex items-center rounded-xl transition-all duration-200 select-none outline-none',
                      // Expanded mode:
                      'px-4 py-3.5 text-[15px] sm:text-base font-semibold gap-x-3.5 w-full',
                      // Collapsible icon mode:
                      'group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:mx-auto',
                      isParentActive
                        ? 'bg-primary/10 text-primary font-bold shadow-xs'
                        : 'text-gray-400 hover:bg-white/5 hover:text-white'
                    )}
                  >
                    {/* Active Indicator Bar on Left */}
                    {isParentActive && (
                      <span className='absolute left-0 top-1/2 -translate-y-1/2 h-8 w-1.5 rounded-r-full bg-primary group-data-[collapsible=icon]:hidden' />
                    )}

                    {/* Icon */}
                    <IconComponent
                      className={cn(
                        'size-5 shrink-0 transition-colors',
                        isParentActive ? 'text-primary' : 'text-gray-400 group-hover:text-white'
                      )}
                    />

                    {/* Title Text */}
                    <span className='truncate group-data-[collapsible=icon]:hidden leading-none'>
                      {title}
                    </span>
                  </Link>
                );

                return (
                  <li key={item.url + item.title} className='w-full'>
                    {isCollapsed ? (
                      <Tooltip delayDuration={0}>
                        <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                        <TooltipContent
                          side='right'
                          align='center'
                          className='font-bold text-xs shadow-xl'
                        >
                          {title}
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      linkContent
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </SidebarContent>

      {/* Footer with User Profile */}
      <SidebarFooter className='p-3 group-data-[collapsible=icon]:p-1.5 border-t border-border/20'>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type='button'
              className='flex w-full items-center gap-3 rounded-xl p-2.5 group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:justify-center text-left hover:bg-muted/40 transition-all outline-none group'
            >
              {user && (
                <UserAvatarProfile
                  className='size-9 rounded-xl border border-border/40 shrink-0'
                  showInfo={!isCollapsed}
                  user={user}
                />
              )}
              <Icons.chevronRight className='ml-auto size-4 text-muted-foreground group-hover:text-foreground transition-transform group-hover:translate-x-0.5 group-data-[collapsible=icon]:hidden' />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className='w-56 rounded-xl border border-border/60 bg-background/95 p-1.5 shadow-2xl backdrop-blur-md'
            side={isCollapsed ? 'right' : 'top'}
            align={isCollapsed ? 'end' : 'end'}
            sideOffset={8}
          >
            <DropdownMenuLabel className='p-2 font-normal'>
              <div className='flex flex-col space-y-0.5'>
                <p className='text-xs font-black text-foreground truncate'>
                  {user?.fullName || 'Master IB'}
                </p>
                <p className='text-[10px] text-muted-foreground font-mono truncate'>
                  {user?.emailAddresses[0]?.emailAddress}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className='cursor-pointer rounded-lg text-xs font-bold'>
              <Link href='/dashboard/setting' className='flex items-center gap-2'>
                <Icons.settings className='size-4 text-muted-foreground' />
                <span>{tNav('setting')}</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className='cursor-pointer rounded-lg text-xs font-bold'>
              <Link href='/dashboard/withdrawal' className='flex items-center gap-2'>
                <Icons.wallet className='size-4 text-muted-foreground' />
                <span>{tNav('withdrawal')}</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => signOut({ redirectUrl: '/auth/sign-in' })}
              className='cursor-pointer rounded-lg text-xs font-bold text-red-400 hover:text-red-300 hover:bg-red-500/10'
            >
              <Icons.logout className='mr-2 size-4' />
              <span>{tCommon('logout')}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
