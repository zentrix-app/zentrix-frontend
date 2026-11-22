import { BaseService } from '@/lib/services/base.service';
import { walletFallbackAdapter } from './fallback';
import type {
  CreatePayoutWalletPayload,
  CreateWithdrawalPayload,
  CreateWithdrawalResponseDto,
  PayoutWalletDto,
  WalletBalanceDto,
  WithdrawalDtoStatus,
  WithdrawalRecordDto
} from './types';

type NumLike = number | string;

// Wallet payloads mix snake_case (backend) and camelCase (mock) keys
interface RawBalance {
  tenant_id?: string;
  tenantId?: string;
  tenant_user_id?: string;
  userId?: string;
  currency?: string;
  available_balance?: NumLike;
  availableBalance?: NumLike;
  pending_balance?: NumLike;
  pendingBalance?: NumLike;
  total_withdrawn?: NumLike;
  totalWithdrawn?: NumLike;
  updated_at?: string;
  updatedAt?: string;
}

interface RawPayoutWallet {
  id: string;
  tenant_user_id?: string;
  userId?: string;
  wallet_address?: string;
  address?: string;
  is_default?: boolean;
  isDefault?: boolean;
  status?: string;
  created_at?: string;
  createdAt?: string;
}

interface RawWithdrawal {
  id: string;
  tenant_id?: string;
  tenantId?: string;
  tenant_user_id?: string;
  userId?: string;
  user_wallet_id?: string;
  payoutWalletId?: string;
  wallet_address?: string;
  payoutAddress?: string;
  amount?: NumLike;
  fee?: NumLike;
  receive_amount?: NumLike;
  netAmount?: NumLike;
  currency?: string;
  status: WithdrawalDtoStatus;
  tx_hash?: string;
  txHash?: string;
  requested_at?: string;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
}

// List endpoints return either a bare array or { data: [...] }
type RawList<T> = T[] | { data?: T[] } | null;

function unwrapList<T>(res: RawList<T>): T[] | null {
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.data)) return res.data;
  return null;
}

export class WalletService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  /**
   * Fetch current balance (available, pending, withdrawn)
   * Matches Go backend: GET /api/v1/wallet/balances/:tenantId/:tenantUserId
   */
  async getBalances(
    tenantId: string = '00000000-0000-0000-0000-000000005101',
    tenantUserId: string = '10000000-0000-0000-0000-000000000001'
  ): Promise<WalletBalanceDto> {
    try {
      const raw = await this.get<RawBalance>(`/balances/${tenantId}/${tenantUserId}`);
      return {
        tenantId: raw.tenant_id || raw.tenantId || tenantId,
        userId: raw.tenant_user_id || raw.userId || tenantUserId,
        currency: raw.currency || 'USD',
        availableBalance: Number(raw.available_balance ?? raw.availableBalance ?? 0),
        pendingBalance: Number(raw.pending_balance ?? raw.pendingBalance ?? 0),
        totalWithdrawn: Number(raw.total_withdrawn ?? raw.totalWithdrawn ?? 0),
        updatedAt: raw.updated_at || raw.updatedAt || new Date().toISOString()
      };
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
    tenantId: string = '00000000-0000-0000-0000-000000005101',
    tenantUserId: string = '10000000-0000-0000-0000-000000000001'
  ): Promise<PayoutWalletDto[]> {
    try {
      const raw = unwrapList(
        await this.get<RawList<RawPayoutWallet>>(`/payout-wallets/${tenantId}/${tenantUserId}`)
      );
      if (!raw) {
        if (process.env.NODE_ENV !== 'production') {
          return walletFallbackAdapter.getPayoutWallets();
        }
        return [];
      }
      return raw.map((w) => ({
        id: w.id,
        userId: w.tenant_user_id || w.userId || tenantUserId,
        chainType: 'EVM',
        address: w.wallet_address || w.address || '',
        isDefault: Boolean(w.is_default ?? w.isDefault),
        verified: w.status === 'ACTIVE' || w.status === 'verified',
        createdAt: w.created_at || w.createdAt || ''
      }));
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
   * Matches Go backend: GET /api/v1/wallet/withdrawals/:tenantId/:tenantUserId
   */
  async getWithdrawals(
    tenantId: string = '00000000-0000-0000-0000-000000005101',
    tenantUserId: string = '10000000-0000-0000-0000-000000000001'
  ): Promise<WithdrawalRecordDto[]> {
    try {
      const raw = unwrapList(
        await this.get<RawList<RawWithdrawal>>(`/withdrawals/${tenantId}/${tenantUserId}`)
      );
      if (!raw) {
        if (process.env.NODE_ENV !== 'production') {
          return walletFallbackAdapter.getWithdrawals();
        }
        return [];
      }
      return raw.map((item) => ({
        id: item.id,
        tenantId: item.tenant_id || item.tenantId || tenantId,
        userId: item.tenant_user_id || item.userId || tenantUserId,
        payoutWalletId: item.user_wallet_id || item.payoutWalletId || '',
        payoutAddress: item.wallet_address || item.payoutAddress,
        amount: Number(item.amount || 0),
        fee: Number(item.fee || 0.2),
        netAmount: Number(item.receive_amount ?? item.netAmount ?? Number(item.amount || 0) - 0.2),
        currency: item.currency || 'USD',
        status: item.status,
        txHash: item.tx_hash || item.txHash,
        createdAt: item.requested_at || item.created_at || item.createdAt || '',
        updatedAt: item.updated_at || item.updatedAt
      }));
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
      const body = {
        tenant_id: payload.tenantId || '00000000-0000-0000-0000-000000005101',
        tenant_user_id: payload.tenantUserId || '10000000-0000-0000-0000-000000000001',
        user_wallet_id: payload.userWalletId || payload.payoutWalletId,
        amount: String(payload.amount),
        idempotency_key:
          payload.idempotencyKey || `wd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        wallet_address: payload.walletAddress || ''
      };
      const res = await this.post<RawWithdrawal>('/withdrawals/request', body);
      return {
        id: res.id,
        status: res.status,
        amount: Number(res.amount),
        fee: Number(res.fee),
        netAmount: Number(res.receive_amount ?? res.netAmount),
        payoutWalletId: res.user_wallet_id || payload.payoutWalletId || '',
        createdAt: res.requested_at || res.created_at || new Date().toISOString()
      };
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return walletFallbackAdapter.createWithdrawal(payload);
      }
      throw err;
    }
  }
}

export const walletService = new WalletService();
