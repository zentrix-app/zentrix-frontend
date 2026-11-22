import Providers from '@/components/layout/providers';
import { Toaster } from '@/components/ui/sonner';
import { fontVariables } from '@/components/themes/font.config';
import { getCurrentTenant } from '@/config/current-tenant';
import { PwaRegistration } from '@/components/pwa/pwa-registration';
import { cn } from '@/lib/utils';
import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import NextTopLoader from 'nextjs-toploader';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { COOKIE_NAME, defaultLocale, Locale, locales } from '@/i18n/config';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Zentrix',
    template: '%s | Zentrix'
  },
  description: 'Automated Rebate Platform - Safe & Transparent',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Zentrix'
  },
  icons: {
    icon: '/assets/icon.png',
    shortcut: '/assets/icon.png',
    apple: '/assets/icons/apple-touch-icon.png'
  },
  keywords: ['Zentrix', 'Rebate Platform'],
  authors: [{ name: 'Zentrix App', url: 'https://github.com/zentrix-app' }],
  creator: 'Zentrix App'
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
    { media: '(prefers-color-scheme: dark)', color: '#0a1117' }
  ],
  viewportFit: 'cover'
};

const SAFE_COLOR_REGEX =
  /^(?:#(?:[0-9a-fA-F]{3,4}){1,2}|(?:rgb|hsl)a?\(\s*[\d.%\s,/+-]+\s*\)|var\(--[\w-]+\))$/;

function sanitizeCssColor(color: string | undefined | null): string | null {
  if (!color || typeof color !== 'string') return null;
  const trimmed = color.trim();
  return SAFE_COLOR_REGEX.test(trimmed) ? trimmed : null;
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const currentTenant = getCurrentTenant();
  const primaryColor = sanitizeCssColor(currentTenant.theme?.primaryColor);
  const primaryForeground = sanitizeCssColor(currentTenant.theme?.primaryForeground);

  const localeCookie = cookieStore.get(COOKIE_NAME)?.value as Locale | undefined;
  const locale = localeCookie && locales.includes(localeCookie) ? localeCookie : defaultLocale;
  const messages = await getMessages();

  return (
    <html lang={locale} className='bg-background text-foreground' suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var theme = localStorage.getItem('zentrix-theme');
                var isLight = theme === 'light';
                document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
                document.documentElement.style.colorScheme = isLight ? 'light' : 'dark';
                var meta = document.querySelector('meta[name="theme-color"]:not([media])') || document.querySelector('meta[name="theme-color"]');
                if (meta) meta.setAttribute('content', isLight ? '#f8fafc' : '#0a1117');
              } catch (e) {}
            `
          }}
        />
        {primaryColor && (
          <style
            dangerouslySetInnerHTML={{
              __html: `
                :root {
                  --primary: ${primaryColor};
                  --ring: ${primaryColor};
                  --sidebar-primary: ${primaryColor};
                  --sidebar-ring: ${primaryColor};
                  --z-primary: ${primaryColor};
                  ${
                    primaryForeground
                      ? `--primary-foreground: ${primaryForeground}; --sidebar-primary-foreground: ${primaryForeground};`
                      : ''
                  }
                }
              `
            }}
          />
        )}
      </head>
      <body
        className={cn(
          'bg-background min-h-dvh overflow-x-hidden overscroll-none font-sans antialiased',
          fontVariables
        )}
      >
        <NextTopLoader color='var(--primary)' showSpinner={false} />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <NuqsAdapter>
            <Providers>
              <PwaRegistration />
              <Toaster />
              {children}
            </Providers>
          </NuqsAdapter>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
