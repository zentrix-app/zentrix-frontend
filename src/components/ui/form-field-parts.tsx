import { useStore } from '@tanstack/react-form';
import type { VariantProps } from 'class-variance-authority';
import * as React from 'react';
import {
  Field as DefaultField,
  FieldError as DefaultFieldError,
  FieldSet as DefaultFieldSet,
  fieldVariants
} from '@/components/ui/field';
import { cn } from '@/lib/utils';
import { FormItemContext, useFieldContext, useFormContext } from './form-context-core';

function FieldSet({ className, children, ...props }: React.ComponentProps<'fieldset'>) {
  const id = React.useId();

  return (
    <FormItemContext.Provider value={{ id }}>
      <DefaultFieldSet className={cn('grid gap-1', className)} {...props}>
        {children}
      </DefaultFieldSet>
    </FormItemContext.Provider>
  );
}

function Field({
  children,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof fieldVariants>) {
  const { errors, formItemId, formDescriptionId, formMessageId, store } = useFieldContext();
  const form = useFormContext();
  const isTouched = useStore(store, (state) => state.meta.isTouched);
  // Show errors after user interaction OR after first submit attempt
  const hasSubmitted = useStore(form.store, (s) => s.submissionAttempts > 0);
  const hasVisibleErrors = !!errors.length && (isTouched || hasSubmitted);

  return (
    <DefaultField
      data-invalid={hasVisibleErrors}
      id={formItemId}
      aria-describedby={
        !hasVisibleErrors ? `${formDescriptionId}` : `${formDescriptionId} ${formMessageId}`
      }
      aria-invalid={hasVisibleErrors}
      {...props}
    >
      {children}
    </DefaultField>
  );
}

function FieldError({ className, ...props }: React.ComponentProps<'p'>) {
  const { errors, formMessageId, store } = useFieldContext();
  const form = useFormContext();
  const isTouched = useStore(store, (state) => state.meta.isTouched);
  const hasSubmitted = useStore(form.store, (s) => s.submissionAttempts > 0);
  if (!errors.length || (!isTouched && !hasSubmitted)) return null;
  return (
    <DefaultFieldError
      data-slot='form-message'
      id={formMessageId}
      className={cn('text-destructive mt-1.5 text-sm', className)}
      {...props}
      errors={errors}
    />
  );
}

export { FieldSet, Field, FieldError };
