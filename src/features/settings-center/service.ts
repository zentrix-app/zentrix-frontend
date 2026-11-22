import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import type { SettingsCenterData, PayoutWallet } from './types';
import type { ViewPersona } from '@/lib/view-persona';
import { SHELL_PERSONAS } from '@/components/layout/portal-shell-mock';
import { getServerAuthUser } from '@/lib/view-persona.server';
import { ACTIVE_TENANT } from '@/config/tenant';

export class SettingsCenterService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  async getSettings(persona: ViewPersona, options?: RequestOptions): Promise<SettingsCenterData> {
    const isTrader = persona === 'f2' || persona === 'f2-unlinked';
    const incomeKind = isTrader ? 'rebate' : 'commission';
    const shell = SHELL_PERSONAS[persona];
    const user = await getServerAuthUser();
    const tenantId = user?.tenantId || shell?.tenantId || ACTIVE_TENANT.id;
    const tenantUserId =
      user?.tenantUserId || shell?.tenantUserId || '10000000-0000-0000-0000-000000000001';

    let payoutWallet: PayoutWallet | null = null;

    if (tenantId && tenantUserId) {
      try {
        const body = await this.get<any>(`/payout-wallets/${tenantId}/${tenantUserId}`, options);
        const wallets = body?.data ?? body;
        if (Array.isArray(wallets) && wallets.length > 0) {
          const defaultWallet = wallets.find((w: any) => w.is_default) || wallets[0];
          payoutWallet = {
            address: defaultWallet.wallet_address || defaultWallet.address,
            verified: defaultWallet.status === 'ACTIVE' || defaultWallet.verified
          };
        }
      } catch {
        // Fall through to empty wallet
      }
    }

    return {
      incomeKind,
      ledger: [],
      payoutWallet
    };
  }
}

export const settingsCenterService = new SettingsCenterService();
