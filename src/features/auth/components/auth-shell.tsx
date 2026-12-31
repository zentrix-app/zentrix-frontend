import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';

/** Frame of every auth route: one centered column, so the only action is the first thing seen. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className='bg-background flex min-h-dvh flex-col px-5 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-8'>
      <header className='flex min-h-11 items-center justify-end gap-2'>
        <LanguageSwitcher />
        <ThemeToggle />
      </header>
      <main className='mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-10 pt-6 pb-16'>
        <Logo className='justify-center' />
        {children}
      </main>
    </div>
  );
}
