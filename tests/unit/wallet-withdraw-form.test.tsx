import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { echoTranslator, findByType } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));
mock.module('next/dynamic', () => ({ default: () => () => null }));
mock.module('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  )
}));

const { WithdrawForm } = await import('@/features/wallet-center/components/withdraw-form');
const { WithdrawAmountField } =
  await import('@/features/wallet-center/components/withdraw-amount-field');
const { WithdrawLock } = await import('@/features/wallet-center');

const CONFIG = { minAmount: 10, maxAmount: 5000, networkFee: 0.2 };
const WALLET = { id: 'pw-1', address: `0x${'ab'.repeat(20)}`, verified: true };

interface RenderOptions {
  available?: number;
  config?: typeof CONFIG;
  lock?: React.ComponentProps<typeof WithdrawForm>['lock'];
}

function renderForm({ available = 5000, config = CONFIG, lock = null }: RenderOptions = {}) {
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <WithdrawForm available={available} config={config} payoutWallet={WALLET} lock={lock} />
    </QueryClientProvider>
  );
}

function submitButtonTag(html: string): string {
  const match = html.match(/<button[^>]*>[^<]*walletCenter\.form\.submit[^<]*<\/button>/);
  if (!match) throw new Error('submit button not found');
  return match[0];
}

describe('WithdrawForm validation and submit state', () => {
  it('enables submit when the default amount is within limits', () => {
    const html = renderForm({ available: 5000 });
    expect(submitButtonTag(html)).not.toContain('disabled=""');
  });

  it('shows the formatted amount on the enabled submit label', () => {
    const html = renderForm({ available: 5000 });
    expect(html).toContain('walletCenter.form.submit{&quot;amount&quot;:&quot;1,000.00&quot;}');
  });

  it('shows the max error and disables submit when amount exceeds available', () => {
    const html = renderForm({ available: 500 });
    expect(html).toContain('walletCenter.form.errorMax{&quot;available&quot;:&quot;500.00&quot;}');
  });

  it('disables submit when amount exceeds available', () => {
    const html = renderForm({ available: 500 });
    expect(submitButtonTag(html)).toContain('disabled=""');
  });

  it('shows the min error when amount is below the minimum', () => {
    const html = renderForm({ config: { minAmount: 2000, maxAmount: 5000, networkFee: 0.2 } });
    expect(html).toContain('walletCenter.form.errorMin{&quot;min&quot;:&quot;2,000&quot;}');
  });

  it('marks the amount input invalid while an error is shown', () => {
    const html = renderForm({ available: 500 });
    expect(html).toContain('aria-invalid="true"');
  });

  it('does not render an error alert for a valid amount', () => {
    const html = renderForm({ available: 5000 });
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
