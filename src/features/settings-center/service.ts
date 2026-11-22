import type { SettingsCenterData, PayoutWallet } from './types';
import { getSettingsMock } from './mock';
import type { ViewPersona } from '@/lib/view-persona';
import { SHELL_PERSONAS } from '@/components/layout/portal-shell-mock';

export class SettingsCenterService {
  async getSettings(persona: ViewPersona): Promise<SettingsCenterData> {
    const fallback = getSettingsMock(persona);
    const shell = SHELL_PERSONAS[persona];
    if (!shell) return fallback;

    try {
      const res = await fetch(`/api/wallet/payout-wallets/${shell.tenantId}/${shell.tenantUserId}`);
      if (res.ok) {
        const body = await res.json();
        const wallets = body?.data;
        if (Array.isArray(wallets) && wallets.length > 0) {
          const defaultWallet =
            wallets.find((w: { is_default?: boolean }) => w.is_default) || wallets[0];
          const payoutWallet: PayoutWallet = {
            address: defaultWallet.wallet_address,
            verified: defaultWallet.status === 'ACTIVE'
          };
          return {
            ...fallback,
            payoutWallet
          };
        }
      }
    } catch {
      // Non-fatal fallback
    }

    return fallback;
  }
}

export const settingsCenterService = new SettingsCenterService();
