import { SessionAccess } from '@/lib/auth/session-access';
import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { echoTranslator } from '../helpers/element-tree';

const localeSwitch = { isPending: false };

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));
mock.module('@/features/settings-center/components/use-account-actions', () => ({
  useLocaleSwitch: () => ({
    locale: 'en',
    isPending: localeSwitch.isPending,
    switchLocale: () => {}
  }),
  useCopyCode: () => async () => {}
}));
mock.module('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  )
}));

const { AccountCard } = await import('@/features/settings-center/components/account-card');
const { PayoutWalletCard } =
  await import('@/features/settings-center/components/payout-wallet-card');
const { AuthContext } = await import('@/lib/auth');
const { tierOfPersona } = await import('@/lib/view-persona');
type Profile = import('@/features/settings-center/components/account-card').UserAccountProfile;

const noop = async () => {};
const AUTH_VALUE = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  access: SessionAccess.ACTIVE,
  login: async () => true,
  register: async () => true,
  logout: noop,
  refreshUser: noop
};
const ADDRESS = `0x${'ab'.repeat(20)}`;
const MASKED_EMAIL = 'u•••r@zentrix.io';
const PERSONA: Profile = {
  name: 'Nguyen Van A',
  email: 'a@zentrix.io',
  initials: 'NA',
  avatarTone: 2,
  tier: 'F1',
  referral: { kind: 'unlinked' } as unknown as Profile['referral']
};

function renderAccount(isPending = false): string {
  localeSwitch.isPending = isPending;
  return renderToStaticMarkup(
    <AuthContext.Provider value={AUTH_VALUE}>
      <AccountCard persona={PERSONA} roleLabel='Trader' exchange={{ name: 'Acme', initial: 'A' }} />
    </AuthContext.Provider>
  );
}

const renderWallet = (wallet: { address: string; verified: boolean } | null) =>
  renderToStaticMarkup(<PayoutWalletCard wallet={wallet} maskedEmail={MASKED_EMAIL} />);

describe('AccountCard', () => {
  it('shows name, email and role label', () => {
    const html = renderAccount();
    expect(html).toContain('Nguyen Van A');
    expect(html).toContain('a@zentrix.io');
    expect(html).toContain('Trader');
  });

  it('shows the exchange name', () => {
    expect(renderAccount()).toContain('Acme');
  });

  it('renders one enabled language button per supported locale', () => {
    const buttons = renderAccount().match(/<button[^>]*aria-pressed[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(1);
    expect(buttons.some((button) => button.includes('disabled'))).toBe(false);
  });

  it('marks the active locale as selected', () => {
    expect(renderAccount()).toContain('aria-pressed="true"');
  });

  it('renders the sign-out button', () => {
    expect(renderAccount()).toContain('settingsCenter.account.signOut');
  });

  it('hides the switching status while idle', () => {
    expect(renderAccount(false)).not.toContain('settingsCenter.account.languageSwitching');
  });

  it('shows the switching status while a locale change is pending', () => {
    expect(renderAccount(true)).toContain('settingsCenter.account.languageSwitching');
  });
});

describe('PayoutWalletCard', () => {
  it('shows the verified badge for a verified wallet', () => {
    expect(renderWallet({ address: ADDRESS, verified: true })).toContain(
      'settingsCenter.wallet.verified'
    );
  });

  it('hides the verified badge for an unverified wallet', () => {
    expect(renderWallet({ address: ADDRESS, verified: false })).not.toContain(
      'settingsCenter.wallet.verified'
    );
  });

  it('shows the full wallet address, not a truncated one', () => {
    expect(renderWallet({ address: ADDRESS, verified: true })).toContain(ADDRESS);
  });

  it('offers the change-wallet action when a wallet exists', () => {
    const html = renderWallet({ address: ADDRESS, verified: true });
    expect(html).toContain('settingsCenter.wallet.change');
    expect(html).not.toContain('settingsCenter.wallet.add');
  });

  it('shows the masked OTP email', () => {
    expect(renderWallet({ address: ADDRESS, verified: true })).toContain(MASKED_EMAIL);
  });

  it('shows the empty state and add action without a wallet', () => {
    const html = renderWallet(null);
    expect(html).toContain('settingsCenter.wallet.emptyTitle');
    expect(html).toContain('settingsCenter.wallet.add');
  });
});

describe('tierOfPersona', () => {
  it.each([
    ['f0', 'F0'],
    ['f1', 'F1'],
    ['f2', 'F2'],
    ['f2-unlinked', 'F2']
  ] as const)('maps persona %s to tier %s', (persona, tier) => {
    expect(tierOfPersona(persona)).toBe(tier);
  });
});
