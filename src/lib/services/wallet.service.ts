import {
  createMockPayoutWallet,
  createMockWithdrawal,
  MOCK_PAYOUT_WALLETS,
  MOCK_WALLET_BALANCES,
  MOCK_WITHDRAWALS,
  setMockDefaultPayoutWallet
} from '@/features/wallet/api/mock';
import {
  CreatePayoutWalletPayload,
  CreateWithdrawalPayload,
  CreateWithdrawalResponseDto,
  PayoutWalletDto,
  WalletBalanceDto,
  WithdrawalRecordDto
} from '@/features/wallet/api/types';
import { BaseService } from './base.service';

export class WalletService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  /**
   * Fetch current balance (available, pending, withdrawn)
   */
  async getBalances(
    tenantId: string = 'default',
    userId: string = 'me'
  ): Promise<WalletBalanceDto> {
    try {
      return await this.get<WalletBalanceDto>(`/balances/${tenantId}/${userId}`);
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return {
          ...MOCK_WALLET_BALANCES,
          tenantId,
          userId
        };
      }
      throw err;
    }
  }

  /**
   * List user EVM payout wallets
   */
  async getPayoutWallets(): Promise<PayoutWalletDto[]> {
    try {
      return await this.get<PayoutWalletDto[]>('/payout-wallets');
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return MOCK_PAYOUT_WALLETS;
      }
      throw err;
    }
  }

  /**
   * Add a new payout wallet
   */
  async createPayoutWallet(payload: CreatePayoutWalletPayload): Promise<PayoutWalletDto> {
    try {
      return await this.post<PayoutWalletDto>('/payout-wallets', payload);
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return createMockPayoutWallet(payload);
      }
      throw err;
    }
  }

  /**
   * Set single default payout wallet
   */
  async setDefaultPayoutWallet(
    walletId: string
  ): Promise<{ success: boolean; defaultWalletId: string }> {
    try {
      return await this.put<{ success: boolean; defaultWalletId: string }>(
        `/payout-wallets/${walletId}/default`
      );
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return setMockDefaultPayoutWallet(walletId);
      }
      throw err;
    }
  }

  /**
   * Fetch user withdrawal history
   */
  async getWithdrawals(): Promise<WithdrawalRecordDto[]> {
    try {
      return await this.get<WithdrawalRecordDto[]>('/withdrawals');
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return MOCK_WITHDRAWALS;
      }
      throw err;
    }
  }

  /**
   * Submit a new withdrawal request
   */
  async createWithdrawal(payload: CreateWithdrawalPayload): Promise<CreateWithdrawalResponseDto> {
    try {
      return await this.post<CreateWithdrawalResponseDto>('/withdrawals', payload);
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return createMockWithdrawal(payload);
      }
      throw err;
    }
  }
}

export const walletService = new WalletService();
