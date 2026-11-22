import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { getCurrentTenant } from '@/config/current-tenant';
import { ZCard, ZGrid, ZIconTile, ZNote, zText } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';
import type { ViewPersona } from '@/lib/view-persona';
import { getServerAuthUser } from '@/lib/view-persona.server';

import { settingsCenterService } from '../service';
import { maskEmail } from '../format';
import { AccountCard } from './account-card';
import { BalanceLedger } from './balance-ledger';
import { PayoutWalletCard } from './payout-wallet-card';

interface SettingsViewProps {
  persona: ViewPersona;
}

export async function SettingsView({ persona }: SettingsViewProps) {
  const t = await getTranslations('settingsCenter.page');
  const tPersona = await getTranslations('portal.persona');
  const tenant = getCurrentTenant();
  const exchange = {
    name: tenant.exchange.name,
    initial: tenant.exchange.name.charAt(0).toLowerCase()
  };
  const user = await getServerAuthUser();
  const settingsData = await settingsCenterService.getSettings(persona);

  const userName = user?.name || user?.email?.split('@')[0] || 'User';
  const userEmail = user?.email || 'user@zentrix.io';
  const userTier = (user?.tier as any) || (persona.toUpperCase() as string) || 'F0';
  const initials = userName.slice(0, 2).toUpperCase();

  const referral =
    user?.tier === 'F0'
      ? { kind: 'own' as const, code: user.referralCode || 'ZENTRIX', audience: 'f1' as const }
      : user?.tier === 'F1'
        ? { kind: 'own' as const, code: user.referralCode || 'AGENT', audience: 'f2' as const }
        : user?.referralCode && user?.referralStatus === 'linked'
          ? {
              kind: 'linked' as const,
              code: user.referralCode,
              since: user.createdAt?.slice(0, 10) || 'Active'
            }
          : { kind: 'unlinked' as const };

  const displayPersona = {
    name: userName,
    email: userEmail,
    initials,
    avatarTone: 1 as const,
    tier: userTier,
    referral
  };

  const roleLabel = user?.tier ? `Role: ${user.tier}` : tPersona(persona);

  return (
    <PageContainer
      pageEyebrow={t('eyebrow', { exchange: exchange.name, role: roleLabel })}
      pageTitle={t('title')}
    >
      <ZGrid>
        <BalanceLedger entries={settingsData.ledger} incomeKind={settingsData.incomeKind} />
        <div className='col-span-12 flex min-w-0 flex-col gap-5 min-[1181px]:col-span-4'>
          <PayoutWalletCard
            wallet={settingsData.payoutWallet}
            maskedEmail={maskEmail(displayPersona.email)}
          />
          <AccountCard persona={displayPersona} roleLabel={roleLabel} exchange={exchange} />
          <ZCard>
            <Link
              href={ROUTES.DASHBOARD.NOTIFICATIONS}
              className='group hover:bg-z-hover focus-visible:outline-z-primary flex items-center gap-3 rounded-[20px] px-5 py-4 focus-visible:outline-2'
            >
              <ZIconTile tone='pri' size='sm'>
                <Icons.zBell size={16} />
              </ZIconTile>
              <span className='min-w-0 flex-1'>
                <span className='block text-[13px] font-semibold'>{t('notifications.title')}</span>
                <span className='text-z-muted block text-[11px]'>
                  {t('notifications.description')}
                </span>
              </span>
              <Icons.zChevronRight
                size={16}
                className='text-z-muted group-hover:text-z-fg shrink-0'
              />
            </Link>
          </ZCard>
          <ZNote>
            <Icons.zInfo size={16} className='text-z-muted mt-0.5 shrink-0' />
            <span className='text-z-text2'>
              {t.rich('walletNote', {
                link: (chunks) => (
                  <Link href={ROUTES.DASHBOARD.WALLET} className={cn(zText.link, 'font-semibold')}>
                    {chunks}
                  </Link>
                )
              })}
            </span>
          </ZNote>
        </div>
      </ZGrid>
    </PageContainer>
  );
}
