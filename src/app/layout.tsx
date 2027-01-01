import Providers from '@/components/layout/providers';
import { FlashToast } from '@/components/layout/flash-toast';
import { Toaster } from '@/components/ui/sonner';
import { fontVariables } from '@/components/themes/font.config';
import { getCurrentTenant } from '@/config/current-tenant';
import { PwaRegistration } from '@/components/pwa/pwa-registration';
import { DEFAULT_THEME, THEME_COLORS, THEME_STORAGE_KEY } from '@/hooks/theme-core';
import { cn } from '@/lib/utils';
import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import NextTopLoader from 'nextjs-toploader';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { COOKIE_NAME, resolveLocale } from '@/i18n/config';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Zentrix',
    template: '%s | Zentrix'
  },
  description: 'Automated Rebate Platform - Safe & Transparent',
  appleWebApp: {
    capable: true,
    // White status bar text over the page, for the dark default theme; iOS cannot change it per user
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

  const locale = resolveLocale(cookieStore.get(COOKIE_NAME)?.value);
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      data-theme={DEFAULT_THEME}
      className='bg-background text-foreground'
      suppressHydrationWarning
    >
      <head>
        {/* Not in `viewport`: Next.js recreates those tags on navigation, which would undo a theme switch */}
        <meta name='theme-color' content={THEME_COLORS[DEFAULT_THEME]} />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var colors = ${JSON.stringify(THEME_COLORS)};
                var theme = localStorage.getItem('${THEME_STORAGE_KEY}');
                if (colors[theme]) {
                  document.documentElement.setAttribute('data-theme', theme);
                  document.documentElement.style.colorScheme = theme;
                  var meta = document.querySelector('meta[name="theme-color"]');
                  if (meta) meta.setAttribute('content', colors[theme]);
                }
              } catch (e) {}
            `
          }}
        />
        {/* Only the raw brand color: each theme derives its own tokens from it in src/styles */}
        {primaryColor && (
          <style
            dangerouslySetInnerHTML={{
              __html: `
                :root {
                  --tenant-primary: ${primaryColor};
                  ${primaryForeground ? `--tenant-primary-foreground: ${primaryForeground};` : ''}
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
              <FlashToast />
              {children}
            </Providers>
          </NuqsAdapter>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
