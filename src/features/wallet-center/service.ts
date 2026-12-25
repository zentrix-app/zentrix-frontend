import type { z } from 'zod';
import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import type { PaginatedResult } from '@/lib/services/service-types';
import {
  normalizeAutoWithdrawConfig,
  normalizeBalance,
  normalizeCreatedWithdrawal,
  normalizePayoutWallet,
  normalizeWithdrawal,
  normalizeWithdrawalLimits
} from './normalizers';
import {
  autoWithdrawWireSchema,
  balanceWireSchema,
  createWithdrawalWireSchema,
  payoutWalletEnvelopeWireSchema,
  payoutWalletListWireSchema,
  withdrawalLimitsWireSchema,
  withdrawalListWireSchema,
  type PayoutWalletWire
} from './schema';
import type {
  AutoWithdrawConfig,
  CreateWithdrawalPayload,
  CreateWithdrawalResponseDto,
  PayoutWalletDto,
  RegisterPayoutWalletPayload,
  UpdateAutoWithdrawPayload,
  VerifyPayoutWalletOtpPayload,
  WalletBalanceDto,
  WithdrawalRecordDto,
  WithdrawConfig
} from './types';

const nowIso = () => new Date().toISOString();

/** Backend list endpoints answer either `[...]` or `{ data: [...] }`. */
function unwrapData(raw: unknown): unknown {
  if (raw && typeof raw === 'object' && 'data' in raw) return raw.data;
  return raw;
}

// Go encodes an empty slice as null; any other non-array shape is a contract break
function parseList<T>(schema: z.ZodType<T[]>, raw: unknown, label: string): T[] {
  const list = unwrapData(raw);
  if (list === null || list === undefined) return [];
  return parseResponse(schema, list, label);
}

function unwrapWallet(raw: unknown, label: string): PayoutWalletWire {
  const wire = parseResponse(payoutWalletEnvelopeWireSchema, unwrapData(raw), label);
  return 'wallet' in wire && wire.wallet ? (wire.wallet as PayoutWalletWire) : wire;
}

// Errors propagate so the UI shows a load error instead of a fake $0 / empty list
export class WalletService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  /** GET /api/v1/wallet/balances/:tenantId/:tenantUserId */
  async getBalances(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<WalletBalanceDto> {
    const raw = await this.get<unknown>(`/balances/${tenantId}/${tenantUserId}`, options);
    const wire = parseResponse(balanceWireSchema, raw, 'wallet balances');
    return normalizeBalance(wire, { tenantId, tenantUserId }, nowIso());
  }

  /** GET /api/v1/wallet/payout-wallets/:tenantId/:tenantUserId */
  async getPayoutWallets(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<PayoutWalletDto[]> {
    const raw = await this.get<unknown>(`/payout-wallets/${tenantId}/${tenantUserId}`, options);
    const wires = parseList(payoutWalletListWireSchema, raw, 'payout wallets');
    return wires.map((wire) => normalizePayoutWallet(wire, tenantUserId));
  }

  /** POST /api/v1/wallet/payout-wallets: PENDING_OTP wallet + emailed OTP; also resends */
  async registerPayoutWallet(
    payload: RegisterPayoutWalletPayload,
    options?: RequestOptions
  ): Promise<PayoutWalletDto> {
    const body = {
      tenant_id: payload.tenantId,
      tenant_user_id: payload.tenantUserId,
      wallet_address: payload.walletAddress
    };
    const raw = await this.post<unknown>('/payout-wallets', body, options);
    return normalizePayoutWallet(unwrapWallet(raw, 'register payout wallet'), payload.tenantUserId);
  }

  /** POST /api/v1/wallet/payout-wallets/verify-otp: wallet becomes ACTIVE and default */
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
    const raw = await this.post<unknown>('/payout-wallets/verify-otp', body, options);
    return normalizePayoutWallet(unwrapWallet(raw, 'verify payout wallet'), payload.tenantUserId);
  }

  /** DELETE /api/v1/wallet/payout-wallets/:id */
  async removePayoutWallet(walletId: string): Promise<void> {
    await this.delete<unknown>(`/payout-wallets/${encodeURIComponent(walletId)}`);
  }

  /** POST /api/v1/wallet/withdrawals/:id/cancel: only while it waits for approval */
  async cancelWithdrawal(withdrawalId: string): Promise<void> {
    await this.post<unknown>(`/withdrawals/${encodeURIComponent(withdrawalId)}/cancel`, {});
  }

  /** GET /api/v1/wallet/withdrawals/limits */
  async getWithdrawalLimits(options?: RequestOptions): Promise<WithdrawConfig> {
    const raw = await this.get<unknown>('/withdrawals/limits', options);
    const wire = parseResponse(withdrawalLimitsWireSchema, unwrapData(raw), 'withdrawal limits');
    return normalizeWithdrawalLimits(wire);
  }

  /** GET /api/v1/wallet/withdrawals/:tenantId/:tenantUserId */
  async getWithdrawals(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<WithdrawalRecordDto[]> {
    const raw = await this.get<unknown>(`/withdrawals/${tenantId}/${tenantUserId}`, options);
    const wires = parseList(withdrawalListWireSchema, raw, 'withdrawals');
    return wires.map((wire) => normalizeWithdrawal(wire, { tenantId, tenantUserId }));
  }

  /** GET /api/v1/wallet/withdrawals/:tenantId/:tenantUserId (paginated) */
  async getWithdrawalsPaginated(
    tenantId: string,
    tenantUserId: string,
    pagination: { page: number; pageSize?: number },
    options?: RequestOptions
  ): Promise<PaginatedResult<WithdrawalRecordDto>> {
    const res = await this.getPaginated<unknown>(
      `/withdrawals/${tenantId}/${tenantUserId}`,
      {
        page: pagination.page,
        page_size: pagination.pageSize ?? 20
      },
      options
    );
    const wires = parseList(withdrawalListWireSchema, res.data, 'withdrawals');
    return {
      data: wires.map((wire) => normalizeWithdrawal(wire, { tenantId, tenantUserId })),
      pagination: res.pagination
    };
  }

  /** POST /api/v1/wallet/withdrawals/request */
  async createWithdrawal(
    payload: CreateWithdrawalPayload,
    options?: RequestOptions
  ): Promise<CreateWithdrawalResponseDto> {
    if (!payload.idempotencyKey) throw new Error('idempotencyKey is required');
    const body = {
      tenant_id: payload.tenantId,
      tenant_user_id: payload.tenantUserId,
      user_wallet_id: payload.userWalletId || payload.payoutWalletId,
      amount: String(payload.amount),
      idempotency_key: payload.idempotencyKey,
      wallet_address: payload.walletAddress || ''
    };
    const raw = await this.post<unknown>('/withdrawals/request', body, options);
    const wire = parseResponse(createWithdrawalWireSchema, raw, 'create withdrawal');
    return normalizeCreatedWithdrawal(wire, payload.payoutWalletId, nowIso());
  }

  /** GET /api/v1/wallet/auto-withdraw/:tenantId/:tenantUserId */
  async getAutoWithdrawConfig(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<AutoWithdrawConfig> {
    const raw = await this.get<unknown>(`/auto-withdraw/${tenantId}/${tenantUserId}`, options);
    const wire = parseResponse(autoWithdrawWireSchema, unwrapData(raw), 'auto withdraw config');
    return normalizeAutoWithdrawConfig(wire);
  }

  /** PUT /api/v1/wallet/auto-withdraw */
  async updateAutoWithdrawConfig(
    payload: UpdateAutoWithdrawPayload,
    options?: RequestOptions
  ): Promise<AutoWithdrawConfig> {
    const body = {
      tenant_id: payload.tenantId,
      tenant_user_id: payload.tenantUserId,
      enabled: payload.enabled,
      threshold: payload.threshold,
      ...(payload.payoutWalletId ? { user_wallet_id: payload.payoutWalletId } : {})
    };
    const raw = await this.put<unknown>('/auto-withdraw', body, options);
    const wire = parseResponse(
      autoWithdrawWireSchema,
      unwrapData(raw),
      'update auto withdraw config'
    );
    return normalizeAutoWithdrawConfig(wire);
  }
}

export const walletService = new WalletService();
