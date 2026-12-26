import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

/* ---------- Button ---------- */

export const zButtonVariants = cva(
  'inline-flex cursor-pointer items-center justify-center gap-2 border font-semibold whitespace-nowrap transition-[color,background-color,border-color,opacity,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-z-primary disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'border-z-line2 bg-z-surface text-z-fg hover:bg-z-hover hover:text-z-fg',
        primary:
          'border-transparent bg-z-primary text-z-on-primary hover:text-z-on-primary hover:opacity-90',
        // Secondary action: neutral at rest so green stays reserved for CTAs and data
        soft: 'border-z-line2 bg-z-surface2 text-z-fg hover:border-z-primary-line hover:text-z-primary-text'
      },
      size: {
        sm: 'h-8 pointer-coarse:min-h-11 rounded-[10px] px-3 text-[13px]',
        md: 'h-10 pointer-coarse:min-h-11 rounded-xl px-4 text-sm',
        lg: 'h-12 rounded-[14px] px-4 text-[15px]'
      }
    },
    defaultVariants: { variant: 'default', size: 'md' }
  }
);

export interface ZButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof zButtonVariants> {
  asChild?: boolean;
}

export function ZButton({ variant, size, asChild, className, type, ...props }: ZButtonProps) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(zButtonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

// Shows only the icon on phones; the label stays as the accessible name
export const zPhoneIconOnly = {
  button: 'max-[700px]:w-11 max-[700px]:px-0',
  label: 'max-[700px]:sr-only'
} as const;

/* ---------- Icon button (topbar) ---------- */

export function ZIconButton({
  className,
  type,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type ?? 'button'}
      className={cn(
        'border-z-line bg-z-surface text-z-text2 hover:bg-z-hover hover:text-z-fg relative inline-flex size-10 pointer-coarse:size-11 cursor-pointer items-center justify-center rounded-xl border',
        className
      )}
      {...props}
    />
  );
}
