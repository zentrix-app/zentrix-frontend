import { NextRequest, NextResponse } from 'next/server';
import { rejectForeignRequest } from '@/lib/gateway/request-guard';
import { errorResponse } from '@/lib/gateway/response';
import { ProfileRefusedError } from '../_lib/backend';
import { clearAuthCookies } from '../_lib/cookies';
import { handleSsoAuthorize, handleSsoCallback } from '../_lib/sso';
import { handleLogout, handleMe, handleRefresh } from '../_lib/session';

type RouteContext = { params: Promise<{ path: string[] }> };
type Handler = (req: NextRequest) => Promise<NextResponse>;

const SSO_ACTION = 'sso';

const notFound = (suffix: string) =>
  errorResponse(`Endpoint not found: /api/auth/${suffix}`, 404, 'NOT_FOUND');

const refusedResponse = ({ status }: ProfileRefusedError) =>
  errorResponse('Tài khoản hoặc phiên đăng nhập không còn hiệu lực', status, 'SESSION_REFUSED');

const notSupported = (message: string) => errorResponse(message, 501, 'NOT_SUPPORTED');

// Password login is not supported: users authenticate exclusively via broker SSO.
const handleLogin: Handler = async () => {
  const res = notSupported(
    'Đăng nhập bằng mật khẩu không được hỗ trợ. Vui lòng đăng nhập qua sàn (SSO).'
  );
  clearAuthCookies(res);
  return res;
};

// auth-svc has no password sign-up: users join via broker SSO.
const handleRegister: Handler = async () =>
  notSupported('Đăng ký bằng mật khẩu không được hỗ trợ. Vui lòng đăng nhập qua sàn (SSO).');

const POST_HANDLERS = new Map<string, Handler>([
  ['login', handleLogin],
  ['register', handleRegister],
  ['logout', handleLogout],
  ['refresh', handleRefresh]
]);

const SSO_HANDLERS = new Map<string, Handler>([
  ['authorize', handleSsoAuthorize],
  ['callback', handleSsoCallback]
]);

export async function POST(req: NextRequest, context: RouteContext): Promise<NextResponse> {
  const refused = rejectForeignRequest(req);
  if (refused) return refused;

  const { path } = await context.params;
  const action = path?.[0] || '';

  try {
    if (action === SSO_ACTION) {
      const subAction = path?.[1] || '';
      const handler = SSO_HANDLERS.get(subAction);
      return handler ? await handler(req) : notFound(`${SSO_ACTION}/${subAction}`);
    }

    const handler = POST_HANDLERS.get(action);
    return handler ? await handler(req) : notFound(action);
  } catch (err) {
    if (err instanceof ProfileRefusedError) {
      const res = refusedResponse(err);
      clearAuthCookies(res);
      return res;
    }
    return errorResponse('Lỗi máy chủ nội bộ', 500, 'INTERNAL_SERVER_ERROR');
  }
}

export async function GET(req: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { path } = await context.params;
  const action = path?.[0] || '';
  if (action !== 'me') return notFound(action);
  try {
    return await handleMe(req);
  } catch (err) {
    // Keeps the cookies: a parallel request may have just replaced them
    if (err instanceof ProfileRefusedError) return refusedResponse(err);
    throw err;
  }
}
