import { useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { MoneyFlowCards } from './money-flow';

/** Frame of every auth route; it lives in the layout, so moving between them only swaps the form. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations('auth.flow');

  return (
    <div className='bg-background grid min-h-dvh lg:grid-cols-2'>
      <div className='flex min-w-0 flex-col px-5 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-8 lg:px-12 lg:pt-6'>
        <header className='flex min-h-11 items-center justify-between gap-3'>
          <Logo />
          <div className='flex items-center gap-2'>
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </header>
        <main className='mx-auto flex w-full max-w-sm flex-1 flex-col pt-10 sm:justify-center sm:py-10'>
          {children}
        </main>
      </div>

      <aside className='border-z-line bg-z-sunken flex flex-col justify-center border-l px-12 py-16 max-lg:hidden xl:px-20'>
        <h2 className='max-w-md text-3xl leading-tight font-bold tracking-tight text-balance xl:text-4xl xl:leading-tight'>
          {t('title')}
        </h2>
        <MoneyFlowCards className='mt-12' />
      </aside>
    </div>
  );
}
