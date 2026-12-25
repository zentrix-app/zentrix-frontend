import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { walletService } from '@/features/wallet-center/service';
import { ChainType, PayoutWalletStatus, WithdrawalDtoStatus } from '@/features/wallet-center/types';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const USER_ID = 'user-1';
const TENANT_ID = 'tenant-1';

type Handler = (url: string, init?: RequestInit) => Response | Promise<Response>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function mockFetch(handler: Handler) {
  globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) =>
    handler(url.toString(), init)
  ) as unknown as typeof fetch;
}

describe('wallet-center data layer (characterization)', () => {
  const origFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = origFetch;
  });
  beforeEach(() => {
    mockFetch(() => jsonResponse({}));
  });

  describe('getBalances', () => {
    it('maps snake_case payload to camelCase DTO with numeric coercion', async () => {
      mockFetch(() =>
        jsonResponse({
          tenant_id: 't',
          tenant_user_id: 'u',
          currency: 'VND',
          available_balance: '12.5',
          pending_balance: 3,
          held_balance: '40.25',
          total_withdrawn: '7',
          updated_at: '2026-01-01T00:00:00Z'
        })
      );
      const result = await walletService.getBalances(TENANT_ID, USER_ID);
      expect(result).toEqual({
        tenantId: 't',
        userId: 'u',
        currency: 'VND',
        availableBalance: 12.5,
        pendingBalance: 3,
        heldBalance: 40.25,
        totalWithdrawn: 7,
        updatedAt: '2026-01-01T00:00:00Z'
      });
    });

    it('accepts camelCase payload and applies defaults for missing fields', async () => {
      mockFetch(() => jsonResponse({ availableBalance: 5 }));
      const result = await walletService.getBalances(TENANT_ID, USER_ID);
      expect(result).toMatchObject({
        tenantId: TENANT_ID,
        userId: USER_ID,
        currency: 'USD',
        availableBalance: 5,
        pendingBalance: 0,
        totalWithdrawn: 0
      });
      expect(typeof result.updatedAt).toBe('string');
    });

    it('rejects instead of faking zero balances when the request fails', async () => {
      mockFetch(() => jsonResponse({ message: 'boom' }, 500));
      await expect(walletService.getBalances(TENANT_ID, USER_ID)).rejects.toThrow();
    });
  });

  describe('getPayoutWallets', () => {
    it('maps enveloped list and derives verified from status', async () => {
      mockFetch(() =>
        jsonResponse({
          data: [
            {
              id: 'w1',
              tenant_user_id: 'u',
              wallet_address: '0xabc',
              is_default: true,
              status: 'ACTIVE',
              created_at: '2026-01-01'
            },
            { id: 'w2', address: '0xdef', isDefault: false, status: 'PENDING', createdAt: 'x' }
          ]
        })
      );
      const result = await walletService.getPayoutWallets(TENANT_ID, USER_ID);
      expect(result).toEqual([
        {
          id: 'w1',
          userId: 'u',
          chainType: ChainType.EVM,
          address: '0xabc',
          status: PayoutWalletStatus.ACTIVE,
          isDefault: true,
          verified: true,
          createdAt: '2026-01-01'
        },
        {
          id: 'w2',
          userId: USER_ID,
          chainType: ChainType.EVM,
          address: '0xdef',
          status: PayoutWalletStatus.PENDING_OTP,
          isDefault: false,
          verified: false,
          createdAt: 'x'
        }
      ]);
    });

    it('accepts a bare array and only treats ACTIVE as verified', async () => {
      mockFetch(() => jsonResponse([{ id: 'w1', address: '0x1', status: 'verified' }]));
      const [wallet] = await walletService.getPayoutWallets(TENANT_ID, USER_ID);
      expect(wallet.verified).toBe(false);
      expect(wallet.isDefault).toBe(false);
    });

    it('rejects non-array payloads and request failures', async () => {
      mockFetch(() => jsonResponse({ data: {} }));
      await expect(walletService.getPayoutWallets(TENANT_ID, USER_ID)).rejects.toThrow();
      mockFetch(() => jsonResponse({}, 500));
      await expect(walletService.getPayoutWallets(TENANT_ID, USER_ID)).rejects.toThrow();
    });
  });

  describe('registerPayoutWallet', () => {
    it('posts the wallet-svc body and maps the enveloped PENDING_OTP wallet', async () => {
      let sent: unknown;
      mockFetch((_url, init) => {
        sent = JSON.parse(String(init?.body));
        return jsonResponse({
          data: {
            wallet: {
              id: 'new',
              tenant_user_id: 'u',
              wallet_address: '0x1',
              status: 'PENDING_OTP'
            },
            otp_code: '000000'
          }
        });
      });
      const result = await walletService.registerPayoutWallet({
        tenantId: TENANT_ID,
        tenantUserId: USER_ID,
        walletAddress: '0xpayload'
      });
      expect(sent).toEqual({
        tenant_id: TENANT_ID,
        tenant_user_id: USER_ID,
        wallet_address: '0xpayload'
      });
      expect(result).toMatchObject({
        id: 'new',
        userId: 'u',
        chainType: ChainType.EVM,
        address: '0x1',
        status: PayoutWalletStatus.PENDING_OTP,
        verified: false
      });
      expect(JSON.stringify(result)).not.toContain('000000');
    });
  });

  describe('getWithdrawals', () => {
    it('maps snake_case rows', async () => {
      mockFetch(() =>
        jsonResponse({
          data: [
            {
              id: 'wd-1',
              tenant_id: 't',
              tenant_user_id: 'u',
              user_wallet_id: 'pw',
              wallet_address: '0xaddr',
              amount: '100',
              fee: 0.5,
              receive_amount: 99.5,
              currency: 'USDT',
              status: WithdrawalDtoStatus.BROADCAST,
              tx_hash: '0xhash',
              requested_at: 'req',
              updated_at: 'upd'
            }
          ]
        })
      );
      const [row] = await walletService.getWithdrawals(TENANT_ID, USER_ID);
      expect(row).toEqual({
        id: 'wd-1',
        tenantId: 't',
        userId: 'u',
        payoutWalletId: 'pw',
        payoutAddress: '0xaddr',
        amount: 100,
        fee: 0.5,
        netAmount: 99.5,
        currency: 'USDT',
        status: WithdrawalDtoStatus.BROADCAST,
        txHash: '0xhash',
        createdAt: 'req',
        updatedAt: 'upd'
      });
    });

    it('uses the record fee only and applies tenant/user fallbacks', async () => {
      mockFetch(() => jsonResponse([{ id: 'wd-2', amount: 50, status: 'CONFIRMED' }]));
      const [row] = await walletService.getWithdrawals(TENANT_ID, USER_ID);
      expect(row).toMatchObject({
        tenantId: TENANT_ID,
        userId: USER_ID,
        amount: 50,
        fee: 0,
        netAmount: 50,
        currency: 'USD',
        status: 'CONFIRMED'
      });
    });

    it('rejects on request failure', async () => {
      mockFetch(() => jsonResponse({}, 500));
      await expect(walletService.getWithdrawals(TENANT_ID, USER_ID)).rejects.toThrow();
    });
  });

  describe('createWithdrawal', () => {
    it('sends snake_case body with the caller key and maps the response', async () => {
      let sent: Record<string, unknown> = {};
      mockFetch((_url, init) => {
        sent = JSON.parse(String(init?.body));
        return jsonResponse({
          id: 'wd-9',
          status: WithdrawalDtoStatus.REQUESTED,
          amount: '500',
          fee: '0.2',
          receive_amount: '499.8',
          user_wallet_id: 'pw-9',
          requested_at: 'req'
        });
      });
      const result = await walletService.createWithdrawal({
        tenantId: TENANT_ID,
        tenantUserId: USER_ID,
        amount: 500,
        payoutWalletId: 'pw-9',
        walletAddress: '0xaddr',
        idempotencyKey: 'wd-attempt-1'
      });
      expect(sent).toMatchObject({
        user_wallet_id: 'pw-9',
        amount: '500',
        wallet_address: '0xaddr'
      });
      expect(sent.idempotency_key).toBe('wd-attempt-1');
      expect(result).toEqual({
        id: 'wd-9',
        status: WithdrawalDtoStatus.REQUESTED,
        amount: 500,
        fee: 0.2,
        netAmount: 499.8,
        payoutWalletId: 'pw-9',
        createdAt: 'req'
      });
    });

    it('falls back to the payload wallet id when the response omits it', async () => {
      mockFetch(() => jsonResponse({ id: 'wd-3', status: 'REQUESTED', amount: 1, fee: 0 }));
      const result = await walletService.createWithdrawal({
        tenantId: TENANT_ID,
        tenantUserId: USER_ID,
        amount: 1,
        payoutWalletId: 'pw-x',
        idempotencyKey: 'wd-attempt-2'
      });
      expect(result.payoutWalletId).toBe('pw-x');
    });
  });
});
