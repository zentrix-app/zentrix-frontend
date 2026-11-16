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
    background_color: '#09090b',
    theme_color: '#09090b',
    orientation: 'any',
    scope: '/',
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
