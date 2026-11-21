export enum PayoutStatusEnum {
  REQUESTED = 'REQUESTED',
  BROADCAST = 'BROADCAST',
  CONFIRMED = 'CONFIRMED',
  FAILED = 'FAILED'
}
export type PayoutStatus = PayoutStatusEnum | 'REQUESTED' | 'BROADCAST' | 'CONFIRMED' | 'FAILED';
export const PayoutStatus = PayoutStatusEnum;

export interface PayoutDetailDto {
  withdrawalId: string;
  tenantId: string;
  tenantUserId: string;
  toAddress: string;
  receiveAmount: number;
  currency: string;
  txHash?: string;
  status: PayoutStatus;
  broadcastAt?: string;
  confirmedAt?: string;
  errorReason?: string;
  updatedAt: string;
}

export interface HotWalletBalanceDto {
  chainType: 'EVM';
  address: string;
  balance: number;
  currency: string;
  updatedAt: string;
}

export interface RetryPayoutResponseDto {
  message: string;
  status: PayoutStatus;
  withdrawalId: string;
}
