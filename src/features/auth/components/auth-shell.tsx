import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';

/** Frame of every auth route: one message and one action over an oversized, muted brand mark. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className='bg-background relative isolate flex min-h-dvh flex-col overflow-hidden px-5 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-8 lg:px-[max(4rem,calc((100vw-90rem)/2))] lg:pt-7'>
      <div
        aria-hidden
        className='from-z-primary/30 to-z-primary/7 [[data-theme=light]_&]:from-z-hover [[data-theme=light]_&]:to-z-sunken absolute top-24 -right-36 -z-10 aspect-[61/46] w-[27rem] bg-linear-to-b mask-[url(/assets/mark.svg)] mask-contain mask-no-repeat md:top-1/2 md:-right-12 md:w-[58vw] md:max-w-[72rem] md:-translate-y-1/2'
      />
      <header className='flex min-h-11 items-center justify-between gap-2'>
        <Logo />
        <div className='flex items-center gap-2'>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>
      <main className='flex flex-1 flex-col justify-end pt-10 md:justify-center md:pb-16'>
        {children}
      </main>
    </div>
  );
}
