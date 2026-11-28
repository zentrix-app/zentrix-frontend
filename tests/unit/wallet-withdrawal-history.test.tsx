import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));

const { WithdrawalHistory, WithdrawalStatus } = await import('@/features/wallet-center');
type WithdrawalRecord = import('@/features/wallet-center').WithdrawalRecord;

const TX_HASH = `0x${'c0ffee'.repeat(10)}${'ab'.repeat(2)}`;

function buildRecord(overrides: Partial<WithdrawalRecord> = {}): WithdrawalRecord {
  return {
    id: 'wd-1',
    code: 'WD-0001',
    createdAt: '12/05 09:30',
    amount: 1250.5,
    received: 1250.3,
    status: WithdrawalStatus.SUCCESS,
    txHash: TX_HASH,
    ...overrides
  };
}

function renderHistory(rows: WithdrawalRecord[]): string {
  return renderToStaticMarkup(<WithdrawalHistory rows={rows} />);
}

describe('WithdrawalHistory status badge mapping', () => {
  it('renders a success row with the "up" tone pill', () => {
    const html = renderHistory([buildRecord({ status: WithdrawalStatus.SUCCESS })]);
    expect(html).toContain('walletCenter.history.status.success');
    expect(html).toContain('text-z-up');
  });

  it('renders a confirming row with the "info" tone pill and confirmation progress', () => {
    const html = renderHistory([
      buildRecord({
        status: WithdrawalStatus.CONFIRMING,
        confirmations: { done: 6, required: 15 },
        txHash: null
      })
    ]);
    expect(html).toContain(
      'walletCenter.history.status.confirming{&quot;done&quot;:6,&quot;required&quot;:15}'
    );
  });

  it('defaults confirmation counters to zero when the record has none', () => {
    const html = renderHistory([buildRecord({ status: WithdrawalStatus.CONFIRMING })]);
    expect(html).toContain('&quot;done&quot;:0,&quot;required&quot;:0');
  });

  it.each([
    [WithdrawalStatus.FAILED_REFUNDED, 'failedRefunded'],
    [WithdrawalStatus.FAILED_BEFORE_SEND, 'failedBeforeSend']
  ])('renders %s with the "down" tone pill', (status, key) => {
    const html = renderHistory([buildRecord({ status })]);
    expect(html).toContain(`walletCenter.history.status.${key}`);
    expect(html).toContain('text-z-down');
  });
});

describe('WithdrawalHistory rows', () => {
  it('formats amount and received with two decimals and grouping', () => {
    const html = renderHistory([buildRecord()]);
    expect(html).toContain('1,250.50');
    expect(html).toContain('1,250.30');
  });

  it('links the transaction hash to the explorer in a new tab', () => {
    const html = renderHistory([buildRecord()]);
    expect(html).toContain(`/tx/${TX_HASH}`);
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('shows an em dash instead of a link when no tx hash exists', () => {
    const html = renderHistory([buildRecord({ txHash: null })]);
    expect(html).not.toContain('<a ');
    expect(html).toContain('—');
  });

  it('renders the empty state when there are no rows', () => {
    const html = renderHistory([]);
    expect(html).toContain('walletCenter.history.empty');
  });

  it('renders every filter option label', () => {
    const html = renderHistory([buildRecord()]);
    expect(html).toMatch(/filters\.all[\s\S]*filters\.running[\s\S]*filters\.failed/);
  });

  it('tolerates rows with a missing id by keying on code and index', () => {
    const rows = [buildRecord({ id: '' }), buildRecord({ id: '', code: 'WD-0002' })];
    expect(renderHistory(rows)).toContain('WD-0002');
  });
});
