import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { walletService } from '@/features/wallet-center/service';
import { ChainType, WithdrawalDtoStatus } from '@/features/wallet-center/types';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const USER_ID = 'user-1';
const TENANT_ID = 'tenant-1';
const DEFAULT_FEE = 0.2;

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

    it('falls back to zero balances when the request fails', async () => {
      mockFetch(() => jsonResponse({ message: 'boom' }, 500));
      const result = await walletService.getBalances(TENANT_ID, USER_ID);
      expect(result).toMatchObject({
        tenantId: TENANT_ID,
        userId: USER_ID,
        currency: 'USD',
        availableBalance: 0,
        pendingBalance: 0,
        totalWithdrawn: 0
      });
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
          isDefault: true,
          verified: true,
          createdAt: '2026-01-01'
        },
        {
          id: 'w2',
          userId: USER_ID,
          chainType: ChainType.EVM,
          address: '0xdef',
          isDefault: false,
          verified: false,
          createdAt: 'x'
        }
      ]);
    });

    it('accepts a bare array and treats status "verified" as verified', async () => {
      mockFetch(() => jsonResponse([{ id: 'w1', address: '0x1', status: 'verified' }]));
      const [wallet] = await walletService.getPayoutWallets(TENANT_ID, USER_ID);
      expect(wallet.verified).toBe(true);
      expect(wallet.isDefault).toBe(false);
    });

    it('returns [] for non-array payloads and request failures', async () => {
      mockFetch(() => jsonResponse({ data: {} }));
      expect(await walletService.getPayoutWallets(TENANT_ID, USER_ID)).toEqual([]);
      mockFetch(() => jsonResponse({}, 500));
      expect(await walletService.getPayoutWallets(TENANT_ID, USER_ID)).toEqual([]);
    });
  });

  describe('createPayoutWallet', () => {
    it('maps the created wallet and posts the payload', async () => {
      let sent: unknown;
      mockFetch((_url, init) => {
        sent = JSON.parse(String(init?.body));
        return jsonResponse({
          data: { id: 'new', tenant_user_id: 'u', wallet_address: '0x1', status: 'ACTIVE' }
        });
      });
      const result = await walletService.createPayoutWallet({
        chainType: ChainType.EVM,
        address: '0xpayload',
        isDefault: true
      });
      expect(sent).toEqual({ chainType: ChainType.EVM, address: '0xpayload', isDefault: true });
      expect(result).toMatchObject({
        id: 'new',
        userId: 'u',
        chainType: ChainType.EVM,
        address: '0x1',
        isDefault: true,
        verified: true
      });
    });

    it('applies defaults for sparse responses', async () => {
      mockFetch(() => jsonResponse({}));
      const result = await walletService.createPayoutWallet({
        chainType: ChainType.EVM,
        address: '0xpayload'
      });
      expect(result).toMatchObject({
        id: 'pw-created',
        userId: '',
        chainType: ChainType.EVM,
        address: '0xpayload',
        isDefault: false,
        verified: false
      });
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

    it('applies default fee, derived net amount and tenant/user fallbacks', async () => {
      mockFetch(() => jsonResponse([{ id: 'wd-2', amount: 50, status: 'CONFIRMED' }]));
      const [row] = await walletService.getWithdrawals(TENANT_ID, USER_ID);
      expect(row).toMatchObject({
        tenantId: TENANT_ID,
        userId: USER_ID,
        amount: 50,
        fee: DEFAULT_FEE,
        netAmount: 50 - DEFAULT_FEE,
        currency: 'USD',
        status: 'CONFIRMED'
      });
    });

    it('returns [] on request failure', async () => {
      mockFetch(() => jsonResponse({}, 500));
      expect(await walletService.getWithdrawals(TENANT_ID, USER_ID)).toEqual([]);
    });
  });

  describe('createWithdrawal', () => {
    it('sends snake_case body with defaults and maps the response', async () => {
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
        amount: 500,
        payoutWalletId: 'pw-9',
        walletAddress: '0xaddr'
      });
      expect(sent).toMatchObject({
        user_wallet_id: 'pw-9',
        amount: '500',
        wallet_address: '0xaddr'
      });
      expect(String(sent.idempotency_key)).toMatch(/^wd-\d+-/);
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
      const result = await walletService.createWithdrawal({ amount: 1, payoutWalletId: 'pw-x' });
      expect(result.payoutWalletId).toBe('pw-x');
    });
  });
});
