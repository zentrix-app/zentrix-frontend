import { NextRequest, NextResponse } from 'next/server';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { errorResponse } from '@/lib/gateway/response';
import { AUTH_COOKIES } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const config = SERVICE_CONFIGS.STREAM;
  if (!config.baseUrl) {
    return errorResponse('Stream service is not configured', 503, 'SERVICE_UNAVAILABLE');
  }

  const { path } = await context.params;
  if (
    path &&
    path.some((seg) => {
      const raw = seg.toLowerCase();
      if (raw.includes('..') || raw.includes('%2e') || raw.includes('/') || raw.includes('\\')) {
        return true;
      }
      try {
        const decoded = decodeURIComponent(seg).toLowerCase();
        if (decoded.includes('..') || decoded.includes('/') || decoded.includes('\\')) {
          return true;
        }
      } catch {
        return true;
      }
      return false;
    })
  ) {
    return errorResponse('Invalid path segment', 400, 'BAD_REQUEST');
  }
  const pathStr = path ? path.join('/') : '';
  const searchParams = req.nextUrl.searchParams.toString();

  const targetUrl = `${config.baseUrl}${config.prefix ? config.prefix : ''}${
    pathStr ? `/${pathStr}` : ''
  }${searchParams ? `?${searchParams}` : ''}`;

  const headers = new Headers();
  headers.set('Accept', 'text/event-stream');

  const accessToken =
    req.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.value ||
    req.headers.get('authorization')?.replace('Bearer ', '');

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  if (config.apiKeyHeader && config.apiKey) {
    headers.set(config.apiKeyHeader, config.apiKey);
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: 'GET',
      headers
    });

    if (!upstream.ok || !upstream.body) {
      return errorResponse(
        `Stream connection failed with status ${upstream.status}`,
        upstream.status
      );
    }

    // Pipe upstream stream directly to client using Web Streams API without buffering
    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
    const stream = new ReadableStream({
      async start(controller) {
        reader = upstream.body!.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
      cancel() {
        reader?.cancel().catch(() => {});
      }
    });

    return new NextResponse(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive'
      }
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Stream gateway error';
    return errorResponse(message, 502, 'BAD_GATEWAY');
  }
}
