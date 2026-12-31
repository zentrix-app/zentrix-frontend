import React from 'react';
import { expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { WithdrawalDtoStatus, type WithdrawalRecordDto } from '@/features/wallet-center/types';
import { toRunningWithdrawals } from '@/features/wallet-center/running-withdrawals';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));

const { WithdrawalStepper } =
  await import('@/features/wallet-center/components/withdrawal-stepper');

const REQUIRED = 'walletCenter.running.blocksRequired{&quot;required&quot;:7}';
const REACHED = 'walletCenter.running.blocksDone{&quot;required&quot;:7}';
const WAITING = 'walletCenter.running.blocksWaiting';

function renderSteps(status: WithdrawalDtoStatus, requiredConfirmations?: number): string {
  const row = {
    id: 'wd-1',
    amount: 20,
    netAmount: 19.8,
    status,
    txHash: `0x${'ab'.repeat(32)}`,
    createdAt: '2026-03-04T09:00:00Z'
  } as WithdrawalRecordDto;
  const [withdrawal] = toRunningWithdrawals([row], new Set([row.id]));
  return renderToStaticMarkup(
    <WithdrawalStepper withdrawal={withdrawal} requiredConfirmations={requiredConfirmations} />
  );
}

it('tells the number of confirmations the backend asks for', () => {
  expect(renderSteps(WithdrawalDtoStatus.BROADCAST, 7)).toContain(REQUIRED);
  expect(renderSteps(WithdrawalDtoStatus.CONFIRMED, 7)).toContain(REACHED);
});

it('names no number while the backend has not told one', () => {
  expect(renderSteps(WithdrawalDtoStatus.BROADCAST)).toContain(WAITING);
  expect(renderSteps(WithdrawalDtoStatus.CONFIRMED)).not.toContain('blocksDone');
});
