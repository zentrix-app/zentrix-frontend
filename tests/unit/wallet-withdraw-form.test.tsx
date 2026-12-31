import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { walletKeys } from '@/lib/query-keys';
import { echoTranslator, findByType } from '../helpers/element-tree';

const richTranslator = (namespace?: string) =>
  Object.assign(echoTranslator(namespace), {
    rich: (key: string, { support }: { support: (chunks: string) => React.ReactNode }) =>
      support(`${namespace}.${key}`)
  });

mock.module('next-intl', () => ({ useTranslations: richTranslator }));
mock.module('@/hooks/use-broker-name', () => ({ useBrokerName: () => 'Acme Broker' }));
mock.module('next/dynamic', () => ({ default: () => () => null }));
mock.module('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  )
}));

const { WithdrawForm } = await import('@/features/wallet-center/components/withdraw-form');
const { WithdrawAmountField } =
  await import('@/features/wallet-center/components/withdraw-amount-field');
const { PhoneWithdrawAction } =
  await import('@/features/wallet-center/components/phone-withdraw-action');
const { PayoutSettings } = await import('@/features/wallet-center/components/payout-settings');
const { BalanceCard, AutoWithdrawSection, WithdrawLock } = await import('@/features/wallet-center');

const CONFIG: React.ComponentProps<typeof WithdrawForm>['config'] = {
  minAmount: 10,
  networkFee: 0.2
};
const WALLET = { id: 'pw-1', address: `0x${'ab'.repeat(20)}`, verified: true };

interface RenderOptions {
  available?: number;
  config?: React.ComponentProps<typeof WithdrawForm>['config'];
  lock?: React.ComponentProps<typeof WithdrawForm>['lock'];
  initialAmount?: number;
}

function renderForm({
  available = 5000,
  config = CONFIG,
  lock = null,
  initialAmount
}: RenderOptions = {}) {
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <WithdrawForm
        available={available}
        config={config}
        payoutWallet={WALLET}
        lock={lock}
        initialAmount={initialAmount}
      />
    </QueryClientProvider>
  );
}

function submitButtonTag(html: string): string {
  const match = html.match(/<button[^>]*>[^<]*walletCenter\.form\.submit[^<]*<\/button>/);
  if (!match) throw new Error('submit button not found');
  return match[0];
}

describe('WithdrawForm validation and submit state', () => {
  it('shows no fee or minimum and blocks submit until the backend sends the limits', () => {
    const html = renderForm({ config: null, initialAmount: 1000 });
    expect(submitButtonTag(html)).toContain('disabled=""');
    expect(html).not.toContain('minHint');
    expect(html).not.toContain('limitHint');
    expect(html).toContain('—');
  });

  it('starts empty with submit disabled and without an error alert on initial load', () => {
    const html = renderForm({ available: 4820 });
    expect(html).not.toContain('role="alert"');
    expect(html).toContain('walletCenter.form.submitEmpty');
    expect(submitButtonTag(html)).toContain('disabled=""');
  });

  it('enables submit when an amount within available balance is provided', () => {
    const html = renderForm({ available: 4820, initialAmount: 4820 });
    expect(submitButtonTag(html)).not.toContain('disabled=""');
    expect(html).toContain('walletCenter.form.submit{&quot;amount&quot;:&quot;4,820.00&quot;}');
  });

  it('shows the max error and disables submit when amount exceeds available', () => {
    const html = renderForm({ available: 500, initialAmount: 1000 });
    expect(html).toContain('walletCenter.form.errorMax{&quot;available&quot;:&quot;500.00&quot;}');
    expect(submitButtonTag(html)).toContain('disabled=""');
  });

  it('shows the min error when amount is below the minimum', () => {
    const html = renderForm({
      config: { minAmount: 2000, networkFee: 0.2 },
      initialAmount: 1000
    });
    expect(html).toContain('walletCenter.form.errorMin{&quot;min&quot;:&quot;2,000&quot;}');
  });

  it('marks the amount input invalid while an error is shown', () => {
    const html = renderForm({ available: 500, initialAmount: 1000 });
    expect(html).toContain('aria-invalid="true"');
  });

  it('does not render an error alert for a valid amount', () => {
    const html = renderForm({ available: 5000, initialAmount: 1000 });
    expect(html).not.toContain('role="alert"');
  });

  it('disables the amount input when the form is locked', () => {
    const html = renderForm({ lock: WithdrawLock.NEGATIVE, available: -20 });
    expect(html).toMatch(/<input[^>]*id="withdraw-amount"[^>]*disabled/);
  });

  it('shows the locked label on submit when locked', () => {
    const html = renderForm({ lock: WithdrawLock.NO_WALLET });
    expect(html).toContain('walletCenter.form.submitLocked');
  });

  it('sends a member without an agent to the broker and support, not to a code', () => {
    const html = renderForm({ lock: WithdrawLock.UNLINKED });
    expect(html).toContain('walletCenter.form.lock.unlinked');
    expect(html).toContain('<a href="/dashboard/support">home.noAgent.text</a>');
    expect(html).not.toContain('link-agent');
  });

  it('disables submit when locked', () => {
    const html = renderForm({ lock: WithdrawLock.NO_WALLET });
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*aria-describedby="withdraw-lock"/);
  });

  it('hides field errors while locked and renders the lock note instead', () => {
    const html = renderForm({ lock: WithdrawLock.NEGATIVE, available: -20 });
    expect(html).not.toContain('role="alert"');
    expect(html).toContain('id="withdraw-lock"');
  });

  it('shows the verified pill only for a verified payout wallet', () => {
    expect(renderForm()).toContain('walletCenter.form.verified');
  });

  it('omits the duplicated withdrawal amount row from the summary', () => {
    const html = renderForm();
    expect(html).not.toContain('walletCenter.form.summaryAmount');
    expect(html).toContain('walletCenter.form.summaryFee');
    expect(html).toContain('walletCenter.form.summaryAfter');
    expect(html).toContain('walletCenter.form.summaryReceive');
  });

  it('renders an inline add-wallet button instead of a settings link when wallet is missing', () => {
    const html = renderForm({ lock: WithdrawLock.NO_WALLET });
    expect(html).toContain('walletCenter.form.addWallet');
    expect(html).not.toContain('walletCenter.form.lock.settingsLink');
  });
});

describe('BalanceCard hub layout', () => {
  it('says there is no payout wallet only when the list was loaded', () => {
    const render = (wallets?: []) =>
      renderToStaticMarkup(
        <QueryClientProvider client={new QueryClient()}>
          <BalanceCard
            balances={{ available: 0, held: 0, processing: 0, withdrawn: 0 }}
            wallets={wallets}
          />
        </QueryClientProvider>
      );
    expect(render()).not.toContain('walletCenter.payoutWallets.empty');
    expect(render([])).toContain('walletCenter.payoutWallets.empty');
  });

  it('renders wallet row and auto-withdraw switch inside BalanceCard without idle placeholder', () => {
    const html = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <BalanceCard
          balances={{ available: 1200, held: 40, processing: 0, withdrawn: 300 }}
          payoutWallet={WALLET}
        />
      </QueryClientProvider>
    );
    expect(html).not.toContain('walletCenter.idle');
    expect(html).not.toContain('walletCenter.balance.rules');
    expect(html).toContain('walletCenter.payoutWallets.title');
    expect(html).toContain('walletCenter.balance.heldHint');
    expect(html).toContain('walletCenter.autoWithdraw.title');
  });
});

describe('phone wallet layout', () => {
  function renderAction(lock: React.ComponentProps<typeof PhoneWithdrawAction>['lock']) {
    return renderToStaticMarkup(
      <PhoneWithdrawAction
        available={50}
        lock={lock}
        loading={false}
        onWithdraw={() => undefined}
        onOpenWalletDialog={() => undefined}
      />
    );
  }

  it('offers the missing wallet step, and explains locks the member cannot resolve here', () => {
    const noWallet = renderAction(WithdrawLock.NO_WALLET);
    expect(noWallet).toContain('walletCenter.phone.addWallet');
    expect(noWallet).not.toContain('disabled=""');
    const frozen = renderAction(WithdrawLock.FROZEN);
    expect(frozen).toContain('disabled=""');
    expect(frozen).toContain('walletCenter.form.lock.frozen');
  });

  it('shows auto-withdraw problems on the collapsed row', () => {
    const render = (config: Record<string, unknown>) => {
      const client = new QueryClient();
      client.setQueryData(walletKeys.autoWithdraw('t', 'u'), { threshold: 100, ...config });
      return renderToStaticMarkup(
        <QueryClientProvider client={client}>
          <PayoutSettings
            payoutWallet={WALLET}
            tenantId='t'
            tenantUserId='u'
            onAddWallet={() => undefined}
          />
        </QueryClientProvider>
      );
    };
    const problem = 'walletCenter.phone.settings.autoProblem';
    expect(render({ enabled: true, available: true })).not.toContain(problem);
    expect(render({ enabled: true, available: false })).toContain(problem);
    expect(render({ enabled: false, available: true, lastError: 'x' })).toContain(problem);
  });
});

describe('AutoWithdrawSection', () => {
  it('shows no threshold before the backend answers and prompts for wallet verification when unverified', () => {
    const html = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <AutoWithdrawSection payoutWallet={null} />
      </QueryClientProvider>
    );
    expect(html).toContain('walletCenter.autoWithdraw.title');
    expect(html).toContain(
      'walletCenter.autoWithdraw.description{&quot;threshold&quot;:&quot;—&quot;}'
    );
    expect(html).toContain('walletCenter.autoWithdraw.requiresWallet');
    expect(html).toContain('role="switch"');
    expect(html).toContain('disabled=""');
  });

  it('hides the wallet verification warning when payout wallet is verified', () => {
    const html = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <AutoWithdrawSection payoutWallet={WALLET} />
      </QueryClientProvider>
    );
    expect(html).not.toContain('walletCenter.autoWithdraw.requiresWallet');
    expect(html).toContain('role="switch"');
  });
});

describe('WithdrawAmountField behavior', () => {
  function buildField(overrides: Partial<React.ComponentProps<typeof WithdrawAmountField>> = {}) {
    const calls = { presets: [] as number[], max: 0, blur: 0, change: [] as string[] };
    const element = WithdrawAmountField({
      raw: '1,000.00',
      error: null,
      locked: false,
      onChange: (e) => calls.change.push(e.target.value),
      onBlur: () => {
        calls.blur += 1;
      },
      onPreset: (percent) => calls.presets.push(percent),
      onMax: () => {
        calls.max += 1;
      },
      ...overrides
    });
    return { element, calls };
  }

  it('renders the 25, 50 and 75 percent presets in order', () => {
    const { element } = buildField();
    expect(renderToStaticMarkup(element)).toMatch(/25%[\s\S]*50%[\s\S]*75%/);
  });

  it('forwards the input change event to onChange', () => {
    const { element, calls } = buildField();
    const [input] = findByType(element, 'input');
    (input!.props.onChange as (e: unknown) => void)({ target: { value: '250' } });
    expect(calls.change).toEqual(['250']);
  });

  it('calls onBlur when the input loses focus', () => {
    const { element, calls } = buildField();
    const [input] = findByType(element, 'input');
    (input!.props.onBlur as () => void)();
    expect(calls.blur).toBe(1);
  });

  it('sets inputMode decimal for mobile numeric keyboards', () => {
    const html = renderToStaticMarkup(buildField().element);
    expect(html).toContain('inputMode="decimal"');
  });

  it('links the input to the error message via aria-describedby', () => {
    const html = renderToStaticMarkup(buildField({ error: 'too much' }).element);
    expect(html).toContain('aria-describedby="withdraw-amount-error"');
  });

  it('renders the error text in an alert region', () => {
    const html = renderToStaticMarkup(buildField({ error: 'too much' }).element);
    expect(html).toMatch(/role="alert"[^>]*>too much</);
  });

  it('disables input and every quick button while locked', () => {
    const html = renderToStaticMarkup(buildField({ locked: true }).element);
    expect((html.match(/disabled=""/g) ?? []).length).toBe(5);
  });
});
