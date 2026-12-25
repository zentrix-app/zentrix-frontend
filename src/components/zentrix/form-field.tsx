import type * as React from 'react';

import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { zFieldClass } from './primitives-data';
import { zText } from './primitives-layout';

interface ZFormFieldProps {
  // Ids `${id}-error` and `${id}-hint` are for the control's aria-describedby
  id: string;
  label: string;
  error?: string | null;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function ZFormField({ id, label, error, hint, className, children }: ZFormFieldProps) {
  return (
    <div className={cn('min-w-0', className)}>
      <label className={zText.label} htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <div id={`${id}-error`} role='alert' className='text-z-down-text mt-2 text-[12px]'>
          {error}
        </div>
      ) : (
        hint && (
          <div id={`${id}-hint`} className='text-z-muted mt-2 text-[12px]'>
            {hint}
          </div>
        )
      )}
    </div>
  );
}

/** aria props that tie a control to the message under it. */
export function fieldAria(id: string, error: string | null | undefined, hasHint = false) {
  return {
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : hasHint ? `${id}-hint` : undefined
  } as const;
}

/** Native select (best on phones) with the arrow of the other fields. */
export function ZNativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <span className='relative block'>
      <select className={cn(zFieldClass, 'appearance-none pr-10', className)} {...props} />
      <Icons.chevronDown
        size={16}
        aria-hidden='true'
        className='text-z-muted pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2'
      />
    </span>
  );
}
