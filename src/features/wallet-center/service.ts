import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { ACTIVE_TENANT } from '@/config/tenant';
import type {
  CreatePayoutWalletPayload,
  CreateWithdrawalPayload,
  CreateWithdrawalResponseDto,
  PayoutWalletDto,
  WalletBalanceDto,
  WithdrawalRecordDto
} from './types';

export class WalletService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  /**
   * Fetch current balance (available, pending, withdrawn)
   * Matches Go backend: GET /api/v1/wallet/balances/:tenantId/:tenantUserId
   */
  async getBalances(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = '10000000-0000-0000-0000-000000000001',
    options?: RequestOptions
  ): Promise<WalletBalanceDto> {
    try {
      const raw = await this.get<any>(`/balances/${tenantId}/${tenantUserId}`, options);
      return {
        tenantId: raw.tenant_id || raw.tenantId || tenantId,
        userId: raw.tenant_user_id || raw.userId || tenantUserId,
        currency: raw.currency || 'USD',
        availableBalance: Number(raw.available_balance ?? raw.availableBalance ?? 0),
        pendingBalance: Number(raw.pending_balance ?? raw.pendingBalance ?? 0),
        totalWithdrawn: Number(raw.total_withdrawn ?? raw.totalWithdrawn ?? 0),
        updatedAt: raw.updated_at || raw.updatedAt || new Date().toISOString()
      };
    } catch {
      return {
        tenantId,
        userId: tenantUserId,
        currency: 'USD',
        availableBalance: 0,
        pendingBalance: 0,
        totalWithdrawn: 0,
        updatedAt: new Date().toISOString()
      };
    }
  }

  /**
   * List user EVM payout wallets
   * Matches Go backend: GET /api/v1/wallet/payout-wallets/:tenantId/:tenantUserId
   */
  async getPayoutWallets(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = '10000000-0000-0000-0000-000000000001',
    options?: RequestOptions
  ): Promise<PayoutWalletDto[]> {
    try {
      let raw = await this.get<any>(`/payout-wallets/${tenantId}/${tenantUserId}`, options);
      if (raw && typeof raw === 'object' && 'data' in raw && Array.isArray(raw.data)) {
        raw = raw.data;
      }
      if (!Array.isArray(raw)) {
        return [];
      }
      return raw.map((w) => ({
        id: w.id,
        userId: w.tenant_user_id || w.userId || tenantUserId,
        chainType: 'EVM',
        address: w.wallet_address || w.address,
        isDefault: Boolean(w.is_default ?? w.isDefault),
        verified: w.status === 'ACTIVE' || w.status === 'verified',
        createdAt: w.created_at || w.createdAt
      }));
    } catch {
      return [];
    }
  }

  /**
   * Add a new payout wallet
   * Matches Go backend: POST /api/v1/wallet/payout-wallets
   */
  async createPayoutWallet(
    payload: CreatePayoutWalletPayload,
    options?: RequestOptions
  ): Promise<PayoutWalletDto> {
    const raw = await this.post<any>('/payout-wallets', payload, options);
    const data = raw?.data ?? raw;
    return {
      id: data.id || 'pw-created',
      userId: data.tenant_user_id || data.userId || '',
      chainType: (data.chainType as 'EVM') || 'EVM',
      address: data.address || data.wallet_address || payload.address,
      isDefault: Boolean(data.is_default ?? data.isDefault ?? payload.isDefault),
      verified: data.status === 'ACTIVE' || data.verified || false,
      createdAt: data.created_at || data.createdAt || new Date().toISOString()
    };
  }

  /**
   * Set single default payout wallet
   */
  async setDefaultPayoutWallet(
    walletId: string,
    options?: RequestOptions
  ): Promise<{ success: boolean; defaultWalletId: string }> {
    return await this.put<{ success: boolean; defaultWalletId: string }>(
      `/payout-wallets/${walletId}/default`,
      undefined,
      options
    );
  }

  /**
   * Fetch user withdrawal history
   * Matches Go backend: GET /api/v1/wallet/withdrawals/:tenantId/:tenantUserId
   */
  async getWithdrawals(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = '10000000-0000-0000-0000-000000000001',
    options?: RequestOptions
  ): Promise<WithdrawalRecordDto[]> {
    try {
      let raw = await this.get<any>(`/withdrawals/${tenantId}/${tenantUserId}`, options);
      if (raw && typeof raw === 'object' && 'data' in raw && Array.isArray(raw.data)) {
        raw = raw.data;
      }
      if (!Array.isArray(raw)) {
        return [];
      }
      return raw.map((item) => ({
        id: item.id,
        tenantId: item.tenant_id || item.tenantId || tenantId,
        userId: item.tenant_user_id || item.userId || tenantUserId,
        payoutWalletId: item.user_wallet_id || item.payoutWalletId,
        payoutAddress: item.wallet_address || item.payoutAddress,
        amount: Number(item.amount || 0),
        fee: Number(item.fee || 0.2),
        netAmount: Number(item.receive_amount ?? item.netAmount ?? Number(item.amount || 0) - 0.2),
        currency: item.currency || 'USD',
        status: item.status as any,
        txHash: item.tx_hash || item.txHash,
        createdAt: item.requested_at || item.created_at || item.createdAt,
        updatedAt: item.updated_at || item.updatedAt
      }));
    } catch {
      return [];
    }
  }

  /**
   * Submit a new withdrawal request
   * Matches Go backend: POST /api/v1/wallet/withdrawals/request
   */
  async createWithdrawal(
    payload: CreateWithdrawalPayload,
    options?: RequestOptions
  ): Promise<CreateWithdrawalResponseDto> {
    const body = {
      tenant_id: payload.tenantId || ACTIVE_TENANT.id,
      tenant_user_id: payload.tenantUserId || '10000000-0000-0000-0000-000000000001',
      user_wallet_id: payload.userWalletId || payload.payoutWalletId,
      amount: String(payload.amount),
      idempotency_key:
        payload.idempotencyKey || `wd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      wallet_address: payload.walletAddress || ''
    };
    const res = await this.post<any>('/withdrawals/request', body, options);
    return {
      id: res.id,
      status: res.status,
      amount: Number(res.amount),
      fee: Number(res.fee),
      netAmount: Number(res.receive_amount ?? res.netAmount),
      payoutWalletId: res.user_wallet_id || payload.payoutWalletId || '',
      createdAt: res.requested_at || res.created_at || new Date().toISOString()
    };
  }
}

export const walletService = new WalletService();
