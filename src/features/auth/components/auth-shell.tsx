import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';

/**
 * Frame of every auth route: one message and one action with an oversized, muted brand mark.
 * It is one screen tall, measured with the browser bars shown, and the mark gives up its height first,
 * so the action is always visible without scrolling.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className='bg-background relative isolate flex h-svh flex-col overflow-x-clip px-5 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-8 lg:px-[max(4rem,calc((100vw-90rem)/2))] lg:pt-7'>
      <header className='flex min-h-11 shrink-0 items-center justify-between gap-2'>
        <Logo />
        <div className='flex items-center gap-2'>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>
      <div
        aria-hidden
        className='from-z-primary/30 to-z-primary/7 [[data-theme=light]_&]:from-z-hover [[data-theme=light]_&]:to-z-sunken mt-6 -mr-20 h-[34svh] min-h-0 bg-linear-to-b mask-[url(/assets/mark.svg)] mask-contain mask-right mask-no-repeat sm:absolute sm:top-1/2 sm:-right-12 sm:-z-10 sm:m-0 sm:aspect-[61/46] sm:h-auto sm:w-[min(58vw,92svh)] sm:-translate-y-1/2'
      />
      <main className='flex shrink-0 flex-col pt-8 sm:flex-1 sm:justify-center sm:pt-4 sm:pb-[6svh]'>
        {children}
      </main>
    </div>
  );
}
