import {
  CreatePayoutWalletPayload,
  CreateWithdrawalPayload,
  CreateWithdrawalResponseDto,
  PayoutWalletDto,
  WalletBalanceDto,
  WithdrawalRecordDto
} from '@/features/wallet/api/types';
import { BaseService } from './base.service';

const MOCK_WALLETS: PayoutWalletDto[] = [
  {
    id: 'pw-001',
    userId: 'user-001',
    chainType: 'EVM',
    address: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
    isDefault: true,
    createdAt: '2026-05-01T08:00:00Z'
  }
];

const MOCK_WITHDRAWALS: WithdrawalRecordDto[] = [
  {
    id: 'wd-001',
    tenantId: 'default',
    userId: 'user-001',
    payoutWalletId: 'pw-001',
    payoutAddress: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
    amount: 5000.0,
    fee: 0,
    netAmount: 5000.0,
    currency: 'USD',
    status: 'CONFIRMED',
    txHash: '0xe8a95d40df35c7f8c057193ab4d5cf33a59bd2d9e05f013d56b4618e4ff88902',
    createdAt: '2026-05-15 14:10:00'
  },
  {
    id: 'wd-002',
    tenantId: 'default',
    userId: 'user-001',
    payoutWalletId: 'pw-001',
    payoutAddress: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
    amount: 3500.0,
    fee: 0,
    netAmount: 3500.0,
    currency: 'USD',
    status: 'CONFIRMED',
    txHash: '0x7a3d92ecf6b7c93848b57a1b3294318c4cbe8495029a1b183fbc3cf72ef13ea0',
    createdAt: '2026-05-02 09:45:00'
  },
  {
    id: 'wd-003',
    tenantId: 'default',
    userId: 'user-001',
    payoutWalletId: 'pw-001',
    payoutAddress: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
    amount: 1200.0,
    fee: 0,
    netAmount: 1200.0,
    currency: 'USD',
    status: 'BROADCAST',
    txHash: '0x4b7f329ea7c89f5bc3e284a1e94cf68bd93b5847293bcfd81ad94cfec839bf01',
    createdAt: '2026-04-20 16:30:00'
  }
];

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
          tenantId,
          userId,
          currency: 'USD',
          availableBalance: 15240.5,
          pendingBalance: 0.0,
          totalWithdrawn: 8500.0,
          updatedAt: new Date().toISOString()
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
        return MOCK_WALLETS;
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
        const newWallet: PayoutWalletDto = {
          id: `pw-${Date.now()}`,
          userId: 'user-001',
          chainType: payload.chainType,
          address: payload.address,
          isDefault: !!payload.isDefault,
          createdAt: new Date().toISOString()
        };
        if (payload.isDefault) {
          MOCK_WALLETS.forEach((w) => {
            w.isDefault = false;
          });
        }
        MOCK_WALLETS.push(newWallet);
        return newWallet;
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
        MOCK_WALLETS.forEach((w) => {
          w.isDefault = w.id === walletId;
        });
        return { success: true, defaultWalletId: walletId };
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
        const newRecord: WithdrawalRecordDto = {
          id: `wd-${Date.now()}`,
          tenantId: 'default',
          userId: 'user-001',
          payoutWalletId: payload.payoutWalletId,
          amount: payload.amount,
          fee: 0,
          netAmount: payload.amount,
          currency: 'USD',
          status: 'REQUESTED',
          createdAt: new Date().toISOString()
        };
        MOCK_WITHDRAWALS.unshift(newRecord);
        return {
          id: newRecord.id,
          status: 'REQUESTED',
          amount: newRecord.amount,
          fee: 0,
          netAmount: newRecord.netAmount,
          payoutWalletId: newRecord.payoutWalletId,
          createdAt: newRecord.createdAt
        };
      }
      throw err;
    }
  }
}

export const walletService = new WalletService();
