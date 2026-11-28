import * as React from 'react';
import { cn } from '@/lib/utils';
import { useFormContext } from './form-context-core';

/**
 * Renders form-level validation errors (cross-field errors).
 * Place inside form.AppForm to show errors from form-level validators.
 *
 * @example
 * ```tsx
 * <form.AppForm>
 *   <form.Form>
 *     <FormErrors />
 *     ...fields...
 *   </form.Form>
 * </form.AppForm>
 * ```
 */
function FormErrors({ className, ...props }: React.ComponentProps<'div'>) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(state) => state.errors}>
      {(errors) => {
        if (!errors.length) return null;
        return (
          <div
            role='alert'
            className={cn(
              'bg-destructive/10 text-destructive mb-4 rounded-md border p-3 text-sm',
              className
            )}
            {...props}
          >
            <ul className='list-disc space-y-1 pl-4'>
              {errors.map((error, i) => (
                <li key={i}>{String(error)}</li>
              ))}
            </ul>
          </div>
        );
      }}
    </form.Subscribe>
  );
}

/**
 * Scrolls to the first field with a validation error.
 * Call after a failed form.handleSubmit() to guide the user to the problem.
 *
 * @example
 * ```tsx
 * onSubmit: ({ value }) => { ... },
 * onSubmitInvalid: () => scrollToFirstError(),
 * ```
 */
function scrollToFirstError() {
  // Fields with errors have data-invalid="true" set by the FormField component
  requestAnimationFrame(() => {
    const firstError = document.querySelector('[data-invalid="true"]');
    if (firstError) {
      firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Focus the first focusable element within the error field
      const focusable = firstError.querySelector<HTMLElement>(
        'input, textarea, select, button, [tabindex]'
      );
      focusable?.focus({ preventScroll: true });
    }
  });
}

export { FormErrors, scrollToFirstError };
