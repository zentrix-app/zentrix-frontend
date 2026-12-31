import Link from 'next/link';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

interface AuthSwitchLinkProps {
  prompt: string;
  label: string;
  href: string;
}

/** Link between sign-in and sign-up; the label moves to its own line rather than breaking inside. */
export function AuthSwitchLink({ prompt, label, href }: AuthSwitchLinkProps) {
  return (
    <p className='border-border text-muted-foreground flex flex-wrap justify-center gap-x-1.5 gap-y-1 border-t pt-5 text-sm'>
      {prompt}
      <Link
        href={href}
        className={cn(
          TOUCH_TARGET,
          'text-foreground hover:text-primary focus-visible:ring-ring/50 rounded-sm font-medium whitespace-nowrap underline underline-offset-4 outline-none focus-visible:ring-[3px]'
        )}
      >
        {label}
      </Link>
    </p>
  );
}
