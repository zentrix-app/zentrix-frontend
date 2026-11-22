import type { SettingsCenterData, PayoutWallet } from './types';
import type { ViewPersona } from '@/lib/view-persona';
import { SHELL_PERSONAS } from '@/components/layout/portal-shell-mock';

export class SettingsCenterService {
  async getSettings(persona: ViewPersona): Promise<SettingsCenterData> {
    const isTrader = persona === 'f2' || persona === 'f2-unlinked';
    const incomeKind = isTrader ? 'rebate' : 'commission';
    const shell = SHELL_PERSONAS[persona];

    let payoutWallet: PayoutWallet | null = null;

    if (shell?.tenantId && shell?.tenantUserId) {
      try {
        const res = await fetch(
          `/api/wallet/payout-wallets/${shell.tenantId}/${shell.tenantUserId}`
        );
        if (res.ok) {
          const body = await res.json();
          const wallets = body?.data;
          if (Array.isArray(wallets) && wallets.length > 0) {
            const defaultWallet = wallets.find((w: any) => w.is_default) || wallets[0];
            payoutWallet = {
              address: defaultWallet.wallet_address || defaultWallet.address,
              verified: defaultWallet.status === 'ACTIVE' || defaultWallet.verified
            };
          }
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
