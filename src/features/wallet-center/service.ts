import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse, parseResponseOr } from '@/lib/services/parse';
import { ACTIVE_TENANT } from '@/config/tenant';
import {
  DEFAULT_TENANT_USER_ID,
  IDEMPOTENCY_KEY_PREFIX,
  IDEMPOTENCY_SUFFIX_LENGTH,
  RADIX_BASE36
} from './constants';
import {
  emptyBalance,
  normalizeBalance,
  normalizeCreatedPayoutWallet,
  normalizeCreatedWithdrawal,
  normalizePayoutWallet,
  normalizeWithdrawal
} from './normalizers';
import {
  balanceWireSchema,
  createWithdrawalWireSchema,
  payoutWalletListWireSchema,
  payoutWalletWireSchema,
  setDefaultWalletWireSchema,
  withdrawalListWireSchema
} from './schema';
import type {
  CreatePayoutWalletPayload,
  CreateWithdrawalPayload,
  CreateWithdrawalResponseDto,
  PayoutWalletDto,
  WalletBalanceDto,
  WithdrawalRecordDto
} from './types';

const nowIso = () => new Date().toISOString();

/** Backend list endpoints answer either `[...]` or `{ data: [...] }`. */
function unwrapData(raw: unknown): unknown {
  if (raw && typeof raw === 'object' && 'data' in raw && raw.data != null) return raw.data;
  return raw;
}

function unwrapList(raw: unknown): unknown {
  if (raw && typeof raw === 'object' && 'data' in raw && Array.isArray(raw.data)) return raw.data;
  return raw;
}

function generateIdempotencyKey(): string {
  const suffix = Math.random()
    .toString(RADIX_BASE36)
    .slice(2, 2 + IDEMPOTENCY_SUFFIX_LENGTH);
  return `${IDEMPOTENCY_KEY_PREFIX}-${Date.now()}-${suffix}`;
}

export class WalletService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  /** GET /api/v1/wallet/balances/:tenantId/:tenantUserId */
  async getBalances(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = DEFAULT_TENANT_USER_ID,
    options?: RequestOptions
  ): Promise<WalletBalanceDto> {
    const scope = { tenantId, tenantUserId };
    try {
      const raw = await this.get<unknown>(`/balances/${tenantId}/${tenantUserId}`, options);
      const wire = parseResponse(balanceWireSchema, raw, 'wallet balances');
      return normalizeBalance(wire, scope, nowIso());
    } catch {
      return emptyBalance(scope, nowIso());
    }
  }

  /** GET /api/v1/wallet/payout-wallets/:tenantId/:tenantUserId */
  async getPayoutWallets(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = DEFAULT_TENANT_USER_ID,
    options?: RequestOptions
  ): Promise<PayoutWalletDto[]> {
    try {
      const raw = await this.get<unknown>(`/payout-wallets/${tenantId}/${tenantUserId}`, options);
      const wires = parseResponseOr(payoutWalletListWireSchema, unwrapList(raw), []);
      return wires.map((wire) => normalizePayoutWallet(wire, tenantUserId));
    } catch {
      return [];
    }
  }

  /** POST /api/v1/wallet/payout-wallets */
  async createPayoutWallet(
    payload: CreatePayoutWalletPayload,
    options?: RequestOptions
  ): Promise<PayoutWalletDto> {
    const raw = await this.post<unknown>('/payout-wallets', payload, options);
    const wire = parseResponse(payoutWalletWireSchema, unwrapData(raw), 'create payout wallet');
    return normalizeCreatedPayoutWallet(wire, payload, nowIso());
  }

  async setDefaultPayoutWallet(
    walletId: string,
    options?: RequestOptions
  ): Promise<{ success: boolean; defaultWalletId: string }> {
    const raw = await this.put<unknown>(`/payout-wallets/${walletId}/default`, undefined, options);
    return parseResponse(setDefaultWalletWireSchema, raw, 'set default payout wallet');
  }

  /** GET /api/v1/wallet/withdrawals/:tenantId/:tenantUserId */
  async getWithdrawals(
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = DEFAULT_TENANT_USER_ID,
    options?: RequestOptions
  ): Promise<WithdrawalRecordDto[]> {
    try {
      const raw = await this.get<unknown>(`/withdrawals/${tenantId}/${tenantUserId}`, options);
      const wires = parseResponseOr(withdrawalListWireSchema, unwrapList(raw), []);
      return wires.map((wire) => normalizeWithdrawal(wire, { tenantId, tenantUserId }));
    } catch {
      return [];
    }
  }

  /** POST /api/v1/wallet/withdrawals/request */
  async createWithdrawal(
    payload: CreateWithdrawalPayload,
    options?: RequestOptions
  ): Promise<CreateWithdrawalResponseDto> {
    const body = {
      tenant_id: payload.tenantId || ACTIVE_TENANT.id,
      tenant_user_id: payload.tenantUserId || DEFAULT_TENANT_USER_ID,
      user_wallet_id: payload.userWalletId || payload.payoutWalletId,
      amount: String(payload.amount),
      idempotency_key: payload.idempotencyKey || generateIdempotencyKey(),
      wallet_address: payload.walletAddress || ''
    };
    const raw = await this.post<unknown>('/withdrawals/request', body, options);
    const wire = parseResponse(createWithdrawalWireSchema, raw, 'create withdrawal');
    return normalizeCreatedWithdrawal(wire, payload.payoutWalletId, nowIso());
  }
}

export const walletService = new WalletService();
