import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Dialog } from '@/components/ui/dialog';
import { echoTranslator, findByType } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator, useLocale: () => 'en' }));

const { BalanceLedger } = await import('@/features/settings-center/components/balance-ledger');
const { LedgerEntryType } = await import('@/features/settings-center/types');
type LedgerEntry = import('@/features/settings-center/types').LedgerEntry;
const { OtpDigitInputs } = await import('@/features/settings-center/components/otp-digit-inputs');
const { ChangeWalletOtpStep } =
  await import('@/features/settings-center/components/change-wallet-otp-step');
const { OTP_LENGTH } = await import('@/features/settings-center/constants');

const ADDRESS = `0x${'ab'.repeat(20)}`;

function buildEntry(overrides: Partial<LedgerEntry> = {}): LedgerEntry {
  return {
    id: 'le-1',
    at: '07/11 09:00',
    type: LedgerEntryType.INCOME,
    reference: 'T-88812345',
    availableChange: 80,
    processingChange: 0,
    availableAfter: 1080,
    processingAfter: 0,
    ...overrides
  };
}

function renderLedger(entries: LedgerEntry[], incomeKind: 'rebate' | 'commission' = 'rebate') {
  return renderToStaticMarkup(<BalanceLedger entries={entries} incomeKind={incomeKind as never} />);
}

describe('BalanceLedger rows', () => {
  it('renders the empty state when there are no entries', () => {
    expect(renderLedger([])).toContain('settingsCenter.ledger.empty.title');
  });

  it('hides the filter control when there are no entries', () => {
    expect(renderLedger([])).not.toContain('settingsCenter.ledger.filterLabel');
  });

  it('renders the entry reference and time', () => {
    const html = renderLedger([buildEntry()]);
    expect(html).toContain('T-88812345');
    expect(html).toContain('07/11 09:00');
  });

  it('prefixes positive changes with a plus sign', () => {
    expect(renderLedger([buildEntry({ availableChange: 80 })])).toContain('+80.00');
  });

  it('prefixes negative changes with a true minus sign', () => {
    const html = renderLedger([
      buildEntry({ type: LedgerEntryType.CLAWBACK, availableChange: -60, availableAfter: 1020 })
    ]);
    expect(html).toContain('−60.00');
  });

  it('labels non-income rows with their translated type', () => {
    const html = renderLedger([buildEntry({ type: LedgerEntryType.WITHDRAW_HOLD })]);
    expect(html).toContain('settingsCenter.ledger.types.withdrawHold');
  });

  it('labels income rows with the income kind label', () => {
    expect(renderLedger([buildEntry()])).toContain('settingsCenter.ledger.income.rebate');
  });

  it('shows a processing note on rows that only move the processing balance', () => {
    const html = renderLedger([
      buildEntry({
        type: LedgerEntryType.WITHDRAW_SUCCESS,
        availableChange: 0,
        processingChange: -500,
        processingAfter: 0
      })
    ]);
    expect(html).toContain('settingsCenter.ledger.processingNote');
  });

  it('highlights a negative available balance with a signed value', () => {
    const html = renderLedger([
      buildEntry({ type: LedgerEntryType.CLAWBACK, availableChange: -200, availableAfter: -20 })
    ]);
    expect(html).toContain('text-z-down-text');
    expect(html).toContain('−20.00');
  });

  it('renders all five ledger column headers', () => {
    const html = renderLedger([buildEntry()]);
    expect(html.match(/settingsCenter\.ledger\.columns\./g)).toHaveLength(5);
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
