import { walletFallbackAdapter } from '@/features/wallet/api/fallback';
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
   * Matches Go backend: GET /api/v1/wallet/balances/:tenantId/:tenantUserId
   */
  async getBalances(
    tenantId: string = 'default',
    tenantUserId: string = 'me'
  ): Promise<WalletBalanceDto> {
    try {
      return await this.get<WalletBalanceDto>(`/balances/${tenantId}/${tenantUserId}`);
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return walletFallbackAdapter.getBalances(tenantId, tenantUserId);
      }
      throw err;
    }
  }

  /**
   * List user EVM payout wallets
   * Matches Go backend: GET /api/v1/wallet/payout-wallets/:tenantId/:tenantUserId
   */
  async getPayoutWallets(
    tenantId: string = 'default',
    tenantUserId: string = 'me'
  ): Promise<PayoutWalletDto[]> {
    try {
      return await this.get<PayoutWalletDto[]>(`/payout-wallets/${tenantId}/${tenantUserId}`);
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return walletFallbackAdapter.getPayoutWallets();
      }
      throw err;
    }
  }

  /**
   * Add a new payout wallet
   * Matches Go backend: POST /api/v1/wallet/payout-wallets
   */
  async createPayoutWallet(payload: CreatePayoutWalletPayload): Promise<PayoutWalletDto> {
    try {
      return await this.post<PayoutWalletDto>('/payout-wallets', payload);
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return walletFallbackAdapter.createPayoutWallet(payload);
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
        return walletFallbackAdapter.setDefaultPayoutWallet(walletId);
      }
      throw err;
    }
  }

  /**
   * Fetch user withdrawal history
   * Matches Go backend: GET /api/v1/wallet/withdrawals
   */
  async getWithdrawals(): Promise<WithdrawalRecordDto[]> {
    try {
      return await this.get<WithdrawalRecordDto[]>('/withdrawals');
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return walletFallbackAdapter.getWithdrawals();
      }
      throw err;
    }
  }

  /**
   * Submit a new withdrawal request
   * Matches Go backend: POST /api/v1/wallet/withdrawals/request
   */
  async createWithdrawal(payload: CreateWithdrawalPayload): Promise<CreateWithdrawalResponseDto> {
    try {
      return await this.post<CreateWithdrawalResponseDto>('/withdrawals/request', payload);
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return walletFallbackAdapter.createWithdrawal(payload);
      }
      throw err;
    }
  }
}

export const walletService = new WalletService();
