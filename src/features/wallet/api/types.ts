export interface WalletBalanceDto {
  tenantId: string;
  userId: string;
  currency: string;
  availableBalance: number;
  pendingBalance: number;
  totalWithdrawn: number;
  updatedAt?: string;
}

export type ChainType = 'EVM';

export interface PayoutWalletDto {
  id: string;
  userId: string;
  chainType: ChainType;
  address: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CreatePayoutWalletPayload {
  chainType: ChainType;
  address: string;
  isDefault?: boolean;
}

export type WithdrawalStatus = 'REQUESTED' | 'BROADCAST' | 'CONFIRMED' | 'FAILED';

export interface WithdrawalRecordDto {
  id: string;
  tenantId: string;
  userId: string;
  payoutWalletId: string;
  payoutAddress?: string;
  amount: number;
  fee: number;
  netAmount: number;
  currency: string;
  status: WithdrawalStatus;
  txHash?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateWithdrawalPayload {
  amount: number;
  payoutWalletId: string;
}

export interface CreateWithdrawalResponseDto {
  id: string;
  status: WithdrawalStatus;
  amount: number;
  fee: number;
  netAmount: number;
  payoutWalletId: string;
  createdAt: string;
}
