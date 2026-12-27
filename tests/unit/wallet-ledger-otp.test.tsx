import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ClawbackReason } from '@/config/constants';
import { Dialog } from '@/components/ui/dialog';
import { echoTranslator, findByType } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator, useLocale: () => 'en' }));

const { BalanceLedger } = await import('@/features/wallet-center/components/balance-ledger');
const { IncomeKind, LedgerEntryType, LedgerFilter } =
  await import('@/features/wallet-center/ledger-types');
type LedgerEntry = import('@/features/wallet-center/ledger-types').LedgerEntry;
const { OtpDigitInputs } = await import('@/features/wallet-center/components/otp-digit-inputs');
const { ChangeWalletOtpStep } =
  await import('@/features/wallet-center/components/change-wallet-otp-step');
const { OTP_LENGTH } = await import('@/features/wallet-center/constants');

const ADDRESS = `0x${'ab'.repeat(20)}`;

function buildEntry(overrides: Partial<LedgerEntry> = {}): LedgerEntry {
  return {
    id: 'le-1',
    at: '07/11/2026 09:00',
    type: LedgerEntryType.INCOME,
    reference: '#88812345',
    clawbackReason: null,
    note: '',
    held: { change: 80, after: 80 },
    available: { change: 0, after: 1000 },
    processing: { change: 0, after: 0 },
    ...overrides
  };
}

const renderLedger = (entries: LedgerEntry[]) =>
  renderToStaticMarkup(
    <BalanceLedger
      entries={entries}
      incomeKind={IncomeKind.REBATE}
      filter={LedgerFilter.ALL}
      onFilterChange={() => {}}
    />
  );

describe('BalanceLedger rows', () => {
  it('renders the empty state without a filter when there are no entries', () => {
    const html = renderLedger([]);
    expect(html).toContain('settingsCenter.ledger.empty.title');
    expect(html).not.toContain('settingsCenter.ledger.filterLabel');
  });

  it('renders the reference, time and what the entry changed', () => {
    const html = renderLedger([buildEntry()]);
    expect(html).toContain('#88812345');
    expect(html).toContain('07/11/2026 09:00');
    expect(html).toContain('+80.00');
    expect(html).toContain('settingsCenter.ledger.income.rebate');
  });

  it('shows a clawback reason and a negative balance with a true minus sign', () => {
    const html = renderLedger([
      buildEntry({
        type: LedgerEntryType.CLAWBACK,
        clawbackReason: ClawbackReason.SCALPING,
        available: { change: -200, after: -20 }
      })
    ]);
    expect(html).toContain('trade.reasons.scalping');
    expect(html).toContain('−20.00');
    expect(html).toContain('−200.00');
  });

  it.each([
    ['a release once, as available', { held: -80, available: 80 }, ['+80.00', 'available']],
    ['a requested withdrawal', { available: -50, processing: 50 }, ['−50.00', 'available']],
    ['a paid withdrawal', { processing: -50 }, ['−50.00', 'processing']],
    [
      'a recall from both balances',
      { held: -30, available: -10 },
      ['−10.00', 'available', '−30.00', 'held']
    ]
  ])('shows %s', (_, changes, expected) => {
    const moves = Object.entries({ held: 0, available: 0, processing: 0, ...changes }).map(
      ([bucket, change]) => [bucket, { change, after: 1000 }]
    );
    const row = renderLedger([buildEntry(Object.fromEntries(moves))]).split('<tbody>')[1]!;
    const shown = [...row.matchAll(/[+−][\d.]+|(?<=ledger\.columns\.)\w+/g)].map(([text]) => text);
    expect(shown).toEqual(expected);
  });
});

const type = (input: { props: Record<string, unknown> }, value: string) =>
  (input.props.onChange as (e: unknown) => void)({ target: { value } });

describe('OtpDigitInputs digit entry', () => {
  function buildInputs(digits: string[] = Array(OTP_LENGTH).fill('')) {
    const focused: number[] = [];
    const refs = {
      current: Array.from({ length: OTP_LENGTH }, (_, index) => ({
        focus: () => focused.push(index),
        select: () => {}
      }))
    } as unknown as React.ComponentProps<typeof OtpDigitInputs>['refs'];
    const changes: string[][] = [];
    const element = OtpDigitInputs({
      digits,
      refs,
      invalid: false,
      disabled: false,
      onDigitsChange: (next) => changes.push(next)
    });
    const inputs = findByType(element, 'input');
    return { element, inputs, changes, focused };
  }

  it('renders one input per OTP digit', () => {
    expect(buildInputs().inputs).toHaveLength(OTP_LENGTH);
  });

  it('stores a typed digit at its index', () => {
    const { inputs, changes } = buildInputs();
    type(inputs[2]!, '7');
    expect(changes[0]).toEqual(['', '', '7', '', '', '']);
  });

  it('moves focus to the next input after a digit is typed', () => {
    const { inputs, focused } = buildInputs();
    type(inputs[2]!, '7');
    expect(focused).toEqual([3]);
  });

  it('does not move focus past the last input', () => {
    const { inputs, focused } = buildInputs();
    type(inputs[OTP_LENGTH - 1]!, '9');
    expect(focused).toEqual([]);
  });

  it('strips non-numeric characters', () => {
    const { inputs, changes } = buildInputs();
    type(inputs[0]!, 'a');
    expect(changes[0]![0]).toBe('');
  });

  it('keeps only the last character when a second digit is typed over an existing one', () => {
    const { inputs, changes } = buildInputs(['1', '', '', '', '', '']);
    type(inputs[0]!, '12');
    expect(changes[0]![0]).toBe('2');
  });

  it('spreads a pasted code across the inputs', () => {
    const { inputs, changes } = buildInputs();
    (inputs[0]!.props.onPaste as (e: unknown) => void)({
      preventDefault: () => {},
      clipboardData: { getData: () => '12-34 56' }
    });
    expect(changes[0]).toEqual(['1', '2', '3', '4', '5', '6']);
  });

  it('clears the previous digit and focuses it on Backspace over an empty input', () => {
    const { inputs, changes, focused } = buildInputs(['1', '2', '', '', '', '']);
    (inputs[2]!.props.onKeyDown as (e: unknown) => void)({
      key: 'Backspace',
      preventDefault: () => {}
    });
    expect(changes[0]).toEqual(['1', '', '', '', '', '']);
    expect(focused).toEqual([1]);
  });

  it('moves focus with the arrow keys', () => {
    const { inputs, focused } = buildInputs();
    (inputs[3]!.props.onKeyDown as (e: unknown) => void)({
      key: 'ArrowRight',
      preventDefault: () => {}
    });
    expect(focused).toEqual([4]);
  });

  it('renders a disabled state when blocked', () => {
    const html = renderToStaticMarkup(
      <OtpDigitInputs
        digits={Array(OTP_LENGTH).fill('')}
        refs={{ current: [] }}
        invalid={false}
        disabled
        onDigitsChange={() => {}}
      />
    );
    expect(html.match(/disabled=""/g)).toHaveLength(OTP_LENGTH);
  });
});

describe('ChangeWalletOtpStep submit state', () => {
  function renderStep(): string {
    return renderToStaticMarkup(
      <Dialog open>
        <ChangeWalletOtpStep
          address={ADDRESS}
          maskedEmail='u***r@zentrix.io'
          onEditAddress={() => {}}
          onVerify={async () => null}
          onResend={async () => null}
          onClose={() => {}}
        />
      </Dialog>
    );
  }

  it('shows the address being verified', () => {
    expect(renderStep()).toContain(ADDRESS);
  });

  it('starts with the verify button disabled until all digits are entered', () => {
    expect(renderStep()).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
  });

  it('renders six empty digit inputs with accessible labels', () => {
    expect(
      renderStep().match(/aria-label="settingsCenter\.walletDialog\.otp\.digit/g)
    ).toHaveLength(OTP_LENGTH);
  });

  it('shows the initial expiry countdown and no error message', () => {
    const html = renderStep();
    expect(html).toContain('15:00');
    expect(html).not.toContain('role="alert"');
  });
});
