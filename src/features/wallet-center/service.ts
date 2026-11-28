import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { ACTIVE_TENANT } from '@/config/tenant';
import type {
  CreateWithdrawalPayload,
  CreateWithdrawalResponseDto,
  PayoutWalletDto,
  PayoutWalletStatus,
  RegisterPayoutWalletPayload,
  VerifyPayoutWalletOtpPayload,
  WalletBalanceDto,
  WithdrawalRecordDto
} from './types';
import { PayoutWalletStatusEnum } from './types';

// Go encodes an empty slice as null; any other non-array shape is a contract break
function toArray(raw: any, label: string): any[] {
  const list = raw && typeof raw === 'object' && 'data' in raw ? raw.data : raw;
  if (list === null || list === undefined) return [];
  if (!Array.isArray(list)) throw new Error(`Unexpected ${label} response shape`);
  return list;
}

export function mapPayoutWallet(raw: any, fallbackUserId = ''): PayoutWalletDto {
  const status = (raw.status || PayoutWalletStatusEnum.PENDING_OTP) as PayoutWalletStatus;
  return {
    id: raw.id,
    userId: raw.tenant_user_id || raw.userId || fallbackUserId,
    chainType: 'EVM',
    address: raw.wallet_address || raw.address,
    status,
    isDefault: Boolean(raw.is_default ?? raw.isDefault),
    verified: status === PayoutWalletStatusEnum.ACTIVE,
    createdAt: raw.created_at || raw.createdAt,
    updatedAt: raw.updated_at || raw.updatedAt
  };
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
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = '10000000-0000-0000-0000-000000000001',
    options?: RequestOptions
  ): Promise<WalletBalanceDto> {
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
    const raw = await this.get<any>(`/payout-wallets/${tenantId}/${tenantUserId}`, options);
    return toArray(raw, 'payout wallets').map((w) => mapPayoutWallet(w, tenantUserId));
  }

  /**
   * Register a payout wallet (PENDING_OTP) and email a 15-minute OTP; also used to resend
   * Matches Go backend: POST /api/v1/wallet/payout-wallets
   */
  async registerPayoutWallet(
    payload: RegisterPayoutWalletPayload,
    options?: RequestOptions
  ): Promise<PayoutWalletDto> {
    const body = {
      tenant_id: payload.tenantId,
      tenant_user_id: payload.tenantUserId,
      wallet_address: payload.walletAddress
    };
    const raw = await this.post<any>('/payout-wallets', body, options);
    // Dev-only otp_code in the response is deliberately ignored
    return mapPayoutWallet(raw?.wallet ?? raw, payload.tenantUserId);
  }

  /**
   * Verify the emailed OTP; the wallet becomes ACTIVE and default
   * Matches Go backend: POST /api/v1/wallet/payout-wallets/verify-otp
   */
  async verifyPayoutWalletOtp(
    payload: VerifyPayoutWalletOtpPayload,
    options?: RequestOptions
  ): Promise<PayoutWalletDto> {
    const body = {
      tenant_id: payload.tenantId,
      tenant_user_id: payload.tenantUserId,
      user_wallet_id: payload.userWalletId,
      otp_code: payload.otpCode
    };
    const raw = await this.post<any>('/payout-wallets/verify-otp', body, options);
    return mapPayoutWallet(raw?.wallet ?? raw, payload.tenantUserId);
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
    const raw = await this.get<any>(`/withdrawals/${tenantId}/${tenantUserId}`, options);
    return toArray(raw, 'withdrawals').map((item) => ({
      id: item.id,
      tenantId: item.tenant_id || item.tenantId || tenantId,
      userId: item.tenant_user_id || item.userId || tenantUserId,
      payoutWalletId: item.user_wallet_id || item.payoutWalletId,
      payoutAddress: item.wallet_address || item.payoutAddress,
      amount: Number(item.amount || 0),
      fee: Number(item.fee || 0.2),
      netAmount: Number(item.receive_amount ?? item.netAmount ?? Number(item.amount || 0) - 0.2),
      currency: item.currency || 'USD',
      status: item.status,
      txHash: item.tx_hash || item.txHash,
      confirmedBlock: item.confirmed_block ?? item.confirmedBlock ?? undefined,
      failureReason: item.failure_reason || item.failureReason || undefined,
      createdAt: item.requested_at || item.created_at || item.createdAt,
      updatedAt: item.updated_at || item.updatedAt
    }));
  }

  /**
   * Submit a new withdrawal request
   * Matches Go backend: POST /api/v1/wallet/withdrawals/request
   */
  async createWithdrawal(
    payload: CreateWithdrawalPayload,
    options?: RequestOptions
  ): Promise<CreateWithdrawalResponseDto> {
    if (!payload.idempotencyKey) throw new Error('idempotencyKey is required');
    const body = {
      tenant_id: payload.tenantId || ACTIVE_TENANT.id,
      tenant_user_id: payload.tenantUserId || '10000000-0000-0000-0000-000000000001',
      user_wallet_id: payload.userWalletId || payload.payoutWalletId,
      amount: String(payload.amount),
      idempotency_key: payload.idempotencyKey,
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
