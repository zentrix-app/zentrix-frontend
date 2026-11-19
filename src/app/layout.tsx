import Providers from '@/components/layout/providers';
import { Toaster } from '@/components/ui/sonner';
import { fontVariables } from '@/components/themes/font.config';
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
  dark: '#0a1117'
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
  themeColor: META_THEME_COLORS.dark
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const currentTenant = getCurrentTenant();

  const localeCookie = cookieStore.get(COOKIE_NAME)?.value as Locale | undefined;
  const locale = localeCookie && locales.includes(localeCookie) ? localeCookie : defaultLocale;
  const messages = await getMessages();

  return (
    <html lang={locale} className='dark' suppressHydrationWarning>
      <head>
        {currentTenant.theme?.primaryColor && (
          <style
            dangerouslySetInnerHTML={{
              __html: `
                :root, .dark {
                  --primary: ${currentTenant.theme.primaryColor};
                  --ring: ${currentTenant.theme.primaryColor};
                  --sidebar-primary: ${currentTenant.theme.primaryColor};
                  --sidebar-ring: ${currentTenant.theme.primaryColor};
                  --z-primary: ${currentTenant.theme.primaryColor};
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
                var d = document.documentElement;
                var t = localStorage.getItem('theme');
                var isDark = t === 'dark' || (!t && true) || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                if (isDark) {
                  d.classList.add('dark');
                  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '${META_THEME_COLORS.dark}');
                } else {
                  d.classList.remove('dark');
                  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '${META_THEME_COLORS.light}');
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
              <Providers>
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
