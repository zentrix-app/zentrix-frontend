/**
 * form-context.tsx — Shared primitives for the TanStack Form + shadcn/ui integration.
 *
 * This barrel re-exports (split into form-context-core, form-field-parts, form-errors,
 * form-field-types, create-form-field):
 *  - React contexts created by TanStack Form (fieldContext, formContext)
 *  - Enhanced useFieldContext with accessibility IDs and error state
 *  - Structural layout components (FormFieldSet, FormField, FormFieldError)
 *  - createFormField() — wraps a base field into a flat, self-wiring component
 *  - FieldConfig types — validators, listeners, asyncDebounceMs
 *  - Type-safe name utilities (WithTypedName, typedField)
 *
 * Consumed by:
 *  - fields/*.tsx  (import structural components + createFormField)
 *  - tanstack-form.tsx (import contexts + re-export everything)
 *
 * This file must NOT import from tanstack-form.tsx or fields/*.tsx to avoid
 * circular dependencies.
 */

import { revalidateLogic } from '@tanstack/react-form';

export type {
  FieldConfig,
  FieldValidatorConfig,
  FieldListenerConfig,
  WithTypedName
} from './form-field-types';

export { typedField } from './form-field-types';
export { fieldContext, formContext, useFieldContext, useFormContext } from './form-context-core';
export { createFormField } from './create-form-field';
export { FormErrors, scrollToFirstError } from './form-errors';
export {
  FieldSet as FormFieldSet,
  Field as FormField,
  FieldError as FormFieldError
} from './form-field-parts';
export { revalidateLogic };
