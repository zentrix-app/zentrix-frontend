import type { MetadataRoute } from 'next';
import { getCurrentTenant } from '@/config/current-tenant';
import { ROUTES } from '@/config/routes';

export default function manifest(): MetadataRoute.Manifest {
  const tenant = getCurrentTenant();
  const brandName = tenant?.brand?.name || 'Zentrix Admin';
  const description =
    tenant?.brand?.meta?.description || 'Automated Rebate Platform - Safe & Transparent';

  return {
    name: brandName,
    short_name: brandName.replace(' Admin', '').replace(' Portal', ''),
    description,
    start_url: ROUTES.DASHBOARD.OVERVIEW,
    display: 'standalone',
    display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
    background_color: '#09090b',
    theme_color: '#09090b',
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
        label: `${brandName} Desktop Analytics Dashboard`
      },
      {
        src: '/assets/screenshots/dashboard-mobile.png',
        sizes: '750x1334',
        type: 'image/png',
        form_factor: 'narrow',
        label: `${brandName} Mobile Overview & Rebates`
      }
    ],
    shortcuts: [
      {
        name: 'Overview',
        url: ROUTES.DASHBOARD.OVERVIEW,
        icons: [{ src: '/assets/icons/icon-192x192.png', sizes: '192x192' }]
      },
      {
        name: 'Exchange Manager',
        url: ROUTES.DASHBOARD.EXCHANGE_MANAGER,
        icons: [{ src: '/assets/icons/icon-192x192.png', sizes: '192x192' }]
      }
    ]
  };
}
