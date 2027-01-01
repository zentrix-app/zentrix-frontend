import type { MetadataRoute } from 'next';
import { getCurrentTenant } from '@/config/current-tenant';
import { DEFAULT_AUTH_REDIRECT } from '@/config/routes';
import { DEFAULT_THEME, THEME_COLORS } from '@/hooks/theme-core';

export default function manifest(): MetadataRoute.Manifest {
  const tenant = getCurrentTenant();
  const brandName = tenant?.brand?.name || 'Zentrix';
  const description =
    tenant?.brand?.meta?.description || 'Automated Rebate Platform - Safe & Transparent';

  return {
    name: brandName,
    short_name: brandName.replace(' Admin', '').replace(' Portal', ''),
    description,
    start_url: DEFAULT_AUTH_REDIRECT,
    display: 'standalone',
    display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
    background_color: THEME_COLORS[DEFAULT_THEME],
    theme_color: THEME_COLORS[DEFAULT_THEME],
    orientation: 'any',
    scope: '/',
    categories: ['finance', 'business', 'utilities'],
    icons: [
      {
        src: '/assets/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png'
      },
      {
        src: '/assets/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png'
      },
      {
        src: '/assets/icons/icon-512x512-maskable.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      }
    ],
    screenshots: [
      {
        src: '/assets/screenshots/dashboard-desktop.png',
        sizes: '1280x720',
        type: 'image/png',
        form_factor: 'wide',
        label: `${brandName} Desktop Trades Ledger`
      },
      {
        src: '/assets/screenshots/dashboard-mobile.png',
        sizes: '750x1334',
        type: 'image/png',
        form_factor: 'narrow',
        label: `${brandName} Mobile Trades & Rebates`
      }
    ],
    shortcuts: [
      {
        name: 'Trades',
        url: DEFAULT_AUTH_REDIRECT,
        icons: [{ src: '/assets/icons/icon-192x192.png', sizes: '192x192' }]
      }
    ]
  };
}
