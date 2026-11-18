import Providers from '@/components/layout/providers';
import { Toaster } from '@/components/ui/sonner';
import { fontVariables } from '@/components/themes/font.config';
import { THEMES, getTenantDefaultTheme } from '@/components/themes/theme.config';
import { getCurrentTenant } from '@/config/current-tenant';
import ThemeProvider from '@/components/themes/theme-provider';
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

const META_THEME_COLORS = {
  light: '#ffffff',
  dark: '#09090b'
};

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
  themeColor: META_THEME_COLORS.light
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const activeThemeValue = cookieStore.get('active_theme')?.value;
  const currentTenant = getCurrentTenant();
  const tenantDefaultTheme = getTenantDefaultTheme(currentTenant.id);
  const isValidTheme = THEMES.some((t) => t.value === activeThemeValue);

  // White-label Lock: Branded tenants lock their brand theme, default tenant allows switching
  const isWhiteLabelTenant = currentTenant.id !== 'default';
  const themeToApply = isWhiteLabelTenant
    ? tenantDefaultTheme
    : isValidTheme
      ? activeThemeValue!
      : tenantDefaultTheme;

  const localeCookie = cookieStore.get(COOKIE_NAME)?.value as Locale | undefined;
  const locale = localeCookie && locales.includes(localeCookie) ? localeCookie : defaultLocale;
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      data-theme={themeToApply}
      data-tenant={currentTenant.id}
    >
      <head>
        {currentTenant.theme?.primaryColor && (
          <style
            dangerouslySetInnerHTML={{
              __html: `
                [data-tenant='${currentTenant.id}'] {
                  --primary: ${currentTenant.theme.primaryColor};
                  --ring: ${currentTenant.theme.primaryColor};
                  --sidebar-primary: ${currentTenant.theme.primaryColor};
                  ${
                    currentTenant.theme.primaryForeground
                      ? `--primary-foreground: ${currentTenant.theme.primaryForeground}; --sidebar-primary-foreground: ${currentTenant.theme.primaryForeground};`
                      : ''
                  }
                }
              `
            }}
          />
        )}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                // Set meta theme color
                if (localStorage.theme === 'dark' || ((!('theme' in localStorage) || localStorage.theme === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '${META_THEME_COLORS.dark}')
                }
              } catch (_) {}
            `
          }}
        />
      </head>
      <body
        className={cn(
          'bg-background overflow-x-hidden overscroll-none font-sans antialiased',
          fontVariables
        )}
      >
        <NextTopLoader color='var(--primary)' showSpinner={false} />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <NuqsAdapter>
            <ThemeProvider
              attribute='class'
              defaultTheme='dark'
              enableSystem
              disableTransitionOnChange
              enableColorScheme
            >
              <Providers activeThemeValue={themeToApply}>
                <PwaRegistration />
                <Toaster />
                {children}
              </Providers>
            </ThemeProvider>
          </NuqsAdapter>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
