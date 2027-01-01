import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const defaultDevOrigins = ['localhost', '127.0.0.1'];
const envDevOrigins = process.env.ALLOWED_DEV_ORIGINS
  ? process.env.ALLOWED_DEV_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : [];
const allowedDevOrigins = Array.from(new Set([...defaultDevOrigins, ...envDevOrigins]));

// Cloudflare injects its Web Analytics script from here; the path carries a version, so allow the host
const CLOUDFLARE_ANALYTICS_ORIGIN = 'https://static.cloudflareinsights.com';

const baseConfig: NextConfig = {
  allowedDevOrigins,
  // Inlined at build time; GitHub Actions sets GITHUB_SHA, local builds have none
  env: { APP_COMMIT_SHA: process.env.GITHUB_SHA ?? '' },
  output: process.env.BUILD_STANDALONE === 'true' ? 'standalone' : undefined,
  experimental: {
    // src/proxy.ts reads the body first and cuts it at 10 MB by default; must cover MAX_UPLOAD_BYTES
    proxyClientMaxBodySize: '17mb'
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production'
  },
  async headers() {
    const contentSecurityPolicy = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline' 'unsafe-eval' ${CLOUDFLARE_ANALYTICS_ORIGIN}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self' ws: wss: http: https:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'"
    ].join('; ');

    const securityHeaders = [
      {
        key: 'Content-Security-Policy',
        value: contentSecurityPolicy
      },
      {
        key: 'X-Frame-Options',
        value: 'DENY'
      },
      {
        key: 'X-Content-Type-Options',
        value: 'nosniff'
      },
      {
        key: 'Referrer-Policy',
        value: 'strict-origin-when-cross-origin'
      },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=()'
      },
      {
        key: 'Cross-Origin-Opener-Policy',
        value: 'same-origin'
      },
      {
        key: 'Cross-Origin-Resource-Policy',
        value: 'same-origin'
      },
      {
        key: 'X-DNS-Prefetch-Control',
        value: 'on'
      }
    ];

    if (process.env.NODE_ENV === 'production') {
      securityHeaders.push({
        key: 'Strict-Transport-Security',
        value: 'max-age=31536000; includeSubDomains'
      });
    }

    return [
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate'
          },
          {
            key: 'Content-Type',
            value: 'application/javascript; charset=utf-8'
          }
        ]
      },
      {
        source: '/manifest.webmanifest',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, must-revalidate'
          }
        ]
      },
      {
        source: '/:path*',
        headers: securityHeaders
      }
    ];
  }
};

const nextConfig = withNextIntl(baseConfig);
export default nextConfig;

import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';
// Starts workerd to give `next dev` the Cloudflare bindings; a build has no use for it
if (process.env.NODE_ENV === 'development') initOpenNextCloudflareForDev();
