'use client';
import { navGroups } from '@/config/nav-config';
import { KBarAnimator, KBarPortal, KBarPositioner, KBarProvider, KBarSearch } from 'kbar';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import RenderResults from './render-result';
import { useFilteredNavGroups } from '@/hooks/use-nav';
import { useAppUser } from '@/lib/auth';

export default function KBar({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const t = useTranslations('portal');
  const { user } = useAppUser();
  const tier = user?.tier || 'F2';
  const filteredGroups = useFilteredNavGroups(navGroups);

  // These action are for the navigation
  const actions = useMemo(() => {
    // Define helper functions inside the useMemo callback to avoid dependency array issues
    const label = (key?: string, fallback = ''): string =>
      key ? t(key as Parameters<typeof t>[0]) : fallback;

    const navigateTo = (url: string) => {
      router.push(url);
    };

    const allItems = filteredGroups.flatMap((group) => group.items);

    return allItems.flatMap((navItem) => {
      const tierKey = (navItem.titleKeyByTier as Record<string, string | undefined> | undefined)?.[
        tier
      ];
      const localizedName = label(tierKey ?? navItem.titleKey, navItem.title);
      const section = t('sidebarLabel');
      const subtitle = t('search.goTo', { name: localizedName });
      const keywords =
        `${localizedName} ${navItem.title} ${navItem.shortcut?.join(' ') ?? ''}`.toLowerCase();

      // Only include base action if the navItem has a real URL and is not just a container
      const baseAction =
        navItem.url !== '#'
          ? {
              id: `${navItem.title.toLowerCase()}Action`,
              name: localizedName,
              shortcut: navItem.shortcut,
              keywords,
              section,
              subtitle,
              perform: () => navigateTo(navItem.url)
            }
          : null;

      // Map child items into actions
      const childActions =
        navItem.items?.map((childItem) => {
          const childTierKey = (
            childItem.titleKeyByTier as Record<string, string | undefined> | undefined
          )?.[tier];
          const childLocalizedName = label(childTierKey ?? childItem.titleKey, childItem.title);
          const childKeywords =
            `${childLocalizedName} ${childItem.title} ${childItem.shortcut?.join(' ') ?? ''}`.toLowerCase();
          return {
            id: `${childItem.title.toLowerCase()}Action`,
            name: childLocalizedName,
            shortcut: childItem.shortcut,
            keywords: childKeywords,
            section: localizedName,
            subtitle: t('search.goTo', { name: childLocalizedName }),
            perform: () => navigateTo(childItem.url)
          };
        }) ?? [];

      // Return only valid actions (ignoring null base actions for containers)
      return baseAction ? [baseAction, ...childActions] : childActions;
    });
  }, [router, filteredGroups, t, tier]);

  return (
    <KBarProvider actions={actions}>
      <KBarComponent>{children}</KBarComponent>
    </KBarProvider>
  );
}
const KBarComponent = ({ children }: { children: React.ReactNode }) => {
  const t = useTranslations('portal');

  return (
    <>
      <KBarPortal>
        <KBarPositioner className='bg-background/80 fixed inset-0 z-99999 p-0! backdrop-blur-sm'>
          <KBarAnimator className='bg-card text-card-foreground relative mt-64! w-full max-w-[600px] -translate-y-12! overflow-hidden rounded-lg border shadow-lg max-[900px]:mx-2 max-[900px]:mt-[calc(0.5rem+env(safe-area-inset-top))]! max-[900px]:translate-y-0!'>
            <div className='bg-card border-border sticky top-0 z-10 border-b'>
              <KBarSearch
                defaultPlaceholder={t('search.placeholder')}
                className='bg-card placeholder:text-muted-foreground w-full border-none px-6 py-4 text-lg outline-hidden focus:ring-0 focus:ring-offset-0 focus:outline-hidden'
              />
            </div>
            {/* Small screens keep the list above the on-screen keyboard */}
            <div className='max-h-[400px] max-[900px]:[&>div]:max-h-[40dvh]!'>
              <RenderResults />
            </div>
          </KBarAnimator>
        </KBarPositioner>
      </KBarPortal>
      {children}
    </>
  );
};
