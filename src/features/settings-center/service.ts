import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { mapPayoutWallet } from '@/features/wallet-center/service';
import { PayoutWalletStatusEnum } from '@/features/wallet-center/types';
import { selectPayoutWallet } from '@/features/wallet-center/withdraw-logic';
import type { SettingsCenterData, PayoutWallet } from './types';
import { ViewPersona } from '@/lib/view-persona';
import { getServerAuthRequestOptions } from '@/lib/services/server-auth';
import { getServerAuthUser } from '@/lib/view-persona.server';

const TRADER_PERSONAS = new Set<ViewPersona>([ViewPersona.F2, ViewPersona.F2_UNLINKED]);
const PAYOUT_WALLET_LOAD_ERROR = 'Failed to load payout wallet';

// Prefer an ACTIVE wallet; a PENDING_OTP one is still shown (unverified) so it can be re-verified
export function pickPayoutWallet(rawList: unknown): PayoutWallet | null {
  const list = rawList && typeof rawList === 'object' && 'data' in rawList ? rawList.data : rawList;
  if (list === null || list === undefined) return null;
  if (!Array.isArray(list)) throw new Error(PAYOUT_WALLET_LOAD_ERROR);
  const wallets = list.map((raw) => mapPayoutWallet(raw));
  const active = selectPayoutWallet(wallets);
  if (active) return { address: active.address, verified: true };
  const pending = wallets.find((w) => w.status === PayoutWalletStatusEnum.PENDING_OTP);
  return pending ? { address: pending.address, verified: false } : null;
}

export class SettingsCenterService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  // Server-only: reads the caller's identity and token from request cookies
  async getSettings(persona: ViewPersona, options?: RequestOptions): Promise<SettingsCenterData> {
    const incomeKind = TRADER_PERSONAS.has(persona) ? 'rebate' : 'commission';
    const [user, authOptions] = await Promise.all([
      getServerAuthUser(),
      getServerAuthRequestOptions()
    ]);

    let payoutWallet: PayoutWallet | null = null;
    let payoutWalletError: string | null = null;

    if (user?.tenantId && user.tenantUserId) {
      try {
        const body = await this.get<unknown>(
          `/payout-wallets/${user.tenantId}/${user.tenantUserId}`,
          { ...authOptions, ...options }
        );
        payoutWallet = pickPayoutWallet(body);
      } catch (err) {
        payoutWalletError = err instanceof Error ? err.message : PAYOUT_WALLET_LOAD_ERROR;
      }
    }

    return {
      incomeKind,
      ledger: [],
      payoutWallet,
      payoutWalletError
    };
  }
}

export const settingsCenterService = new SettingsCenterService();
