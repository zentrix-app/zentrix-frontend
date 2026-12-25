import type { z } from 'zod';
import type { hotWalletBalanceDtoSchema, payoutDetailWireSchema } from './schema';

export enum PayoutStatus {
  // Not signed yet: waits for vault funds or the next daily limit
  QUEUED = 'QUEUED',
  PENDING = 'PENDING',
  SIGNING = 'SIGNING',
  REQUESTED = 'REQUESTED',
  BROADCAST = 'BROADCAST',
  CONFIRMED = 'CONFIRMED',
  FAILED = 'FAILED',
  NEEDS_REVIEW = 'NEEDS_REVIEW'
}

export enum PayoutQueueReason {
  DAILY_LIMIT = 'DAILY_LIMIT',
  VAULT_FUNDS = 'VAULT_FUNDS',
  VAULT_PAUSED = 'VAULT_PAUSED'
}

export enum PayoutChainType {
  EVM = 'EVM'
}

export type PayoutDetailWire = z.output<typeof payoutDetailWireSchema>;
export type HotWalletBalanceRaw = z.output<typeof hotWalletBalanceDtoSchema>;

export interface PayoutDetailDto {
  withdrawalId: string;
  tenantId?: string;
  tenantUserId?: string;
  toAddress: string;
  receiveAmount: number;
  currency: string;
  txHash?: string;
  status: PayoutStatus;
  broadcastAt?: string;
  confirmedAt?: string;
  confirmedBlock?: number;
  errorReason?: string;
  // Set only while QUEUED
  queueReason?: PayoutQueueReason;
  nextAttemptAt?: string;
  updatedAt?: string;
}

export interface HotWalletBalanceDto {
  chainType: PayoutChainType;
  network?: string;
  address: string;
  balance: number;
  nativeGasBnb?: number;
  trackedCount?: number;
  currency: string;
  updatedAt: string;
}
