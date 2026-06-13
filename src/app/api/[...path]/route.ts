import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_API_URL;

// Headers to forward to the backend
const FORWARDED_HEADERS = ['content-type', 'x-broker-slug', 'x-signature', 'x-timestamp'];

async function proxyHandler(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  if (!BACKEND_URL) {
    return NextResponse.json(
      { message: 'Backend URL not configured', statusCode: 503 },
      { status: 503 }
    );
  }

  const { path } = await context.params;
  const pathStr = path.join('/');
  const searchParams = req.nextUrl.searchParams.toString();
  const backendUrl = `${BACKEND_URL}/api/v1/${pathStr}${searchParams ? `?${searchParams}` : ''}`;

  // Build forwarded headers
  const headers = new Headers();
  for (const key of FORWARDED_HEADERS) {
    const value = req.headers.get(key);
    if (value) headers.set(key, value);
  }

  // Inject backend JWT from cookie (set by auth-api after login)
  const accessToken = req.cookies.get('zentrix_access_token')?.value;
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  // Determine if there is a body to forward
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  let body: BodyInit | undefined;
  if (hasBody) {
    try {
      const text = await req.text();
      if (text) body = text;
    } catch {
      // no body
    }
  }

  try {
    const upstream = await fetch(backendUrl, {
      method: req.method,
      headers,
      body,
      // Required so fetch doesn't decompress body before forwarding
      ...(hasBody && ({ duplex: 'half' } as RequestInit))
    });

    const contentType = upstream.headers.get('content-type') ?? 'application/json';
    const responseBody = await upstream.text();

    return new NextResponse(responseBody, {
      status: upstream.status,
      headers: { 'Content-Type': contentType }
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Proxy error';
    return NextResponse.json({ message, statusCode: 502 }, { status: 502 });
  }
}

export const GET = proxyHandler;
export const POST = proxyHandler;
export const PUT = proxyHandler;
export const PATCH = proxyHandler;
export const DELETE = proxyHandler;
