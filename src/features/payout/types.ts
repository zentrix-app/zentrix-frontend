import type { z } from 'zod';
import type {
  hotWalletBalanceDtoSchema,
  payoutDetailDtoSchema,
  retryPayoutResponseDtoSchema
} from './schema';

export enum PayoutStatus {
  REQUESTED = 'REQUESTED',
  BROADCAST = 'BROADCAST',
  CONFIRMED = 'CONFIRMED',
  FAILED = 'FAILED'
}

export enum PayoutChainType {
  EVM = 'EVM'
}

export type PayoutDetailDto = z.output<typeof payoutDetailDtoSchema>;
export type RetryPayoutResponseDto = z.output<typeof retryPayoutResponseDtoSchema>;
export type HotWalletBalanceRaw = z.output<typeof hotWalletBalanceDtoSchema>;

export interface HotWalletBalanceDto {
  chainType: PayoutChainType;
  address: string;
  balance: number;
  currency: string;
  updatedAt: string;
}
