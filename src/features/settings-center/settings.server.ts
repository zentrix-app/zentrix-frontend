import type { RequestOptions } from '@/lib/services/base.service';
import { getServerAuthRequestOptions } from '@/lib/services/server-auth';
import type { ViewPersona } from '@/lib/view-persona';
import { getServerAuthUser } from '@/lib/view-persona.server';
import { PAYOUT_WALLET_LOAD_ERROR } from './constants';
import { incomeKindOfPersona } from './mappers';
import { settingsCenterService } from './service';
import type { PayoutWallet, SettingsCenterData } from './types';

/** Server-only: resolves the signed-in user, then composes the settings page data. */
export async function getSettingsCenterData(
  persona: ViewPersona,
  options?: RequestOptions
): Promise<SettingsCenterData> {
  const [user, authOptions] = await Promise.all([
    getServerAuthUser(),
    getServerAuthRequestOptions()
  ]);
  let payoutWallet: PayoutWallet | null = null;
  let payoutWalletError: string | null = null;

  // Only the caller's own ids; no seed or tenant-config fallback
  if (user?.tenantId && user.tenantUserId) {
    try {
      payoutWallet = await settingsCenterService.getPayoutWallet(user.tenantId, user.tenantUserId, {
        ...authOptions,
        ...options
      });
    } catch (err) {
      payoutWalletError = err instanceof Error ? err.message : PAYOUT_WALLET_LOAD_ERROR;
    }
  }

  return { incomeKind: incomeKindOfPersona(persona), ledger: [], payoutWallet, payoutWalletError };
}
