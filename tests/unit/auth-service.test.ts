import { afterEach, describe, expect, it, mock } from 'bun:test';
import { authService } from '@/lib/auth/service';

const USER = { id: '1', email: 'a@b.c', name: 'A', tier: 'F1', status: 'active' };
const realFetch = globalThis.fetch;

function answer(body: unknown, status = 200) {
  const fetchMock = mock(async () => new Response(JSON.stringify(body), { status }));
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('AuthService.getSession', () => {
  it('returns the signed-in user', async () => {
    answer({ success: true, data: { user: { ...USER, tenantId: 't-1' } } });
    const session = await authService.getSession();
    expect(session.status).toBe(200);
    expect(session.user).toMatchObject({ ...USER, tenantId: 't-1' } as object);
  });

  it.each([401, 403, 500])('reports a %d once, without a user', async (status) => {
    const fetchMock = answer({ success: false, error: { message: 'no', status } }, status);
    expect(await authService.getSession()).toEqual({ status, user: null });
    // The session hook owns the refresh, so the service must not retry by itself
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('gives no user for a profile with an unknown tier', async () => {
    answer({ success: true, data: { user: { ...USER, tier: 'F9' } } });
    expect((await authService.getSession()).user).toBeNull();
  });

  it('throws when the network is down', async () => {
    globalThis.fetch = mock(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    await expect(authService.getSession()).rejects.toThrow('Failed to fetch');
  });
});
