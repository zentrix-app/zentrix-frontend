import type { AnyFieldApi, DeepKeys } from '@tanstack/form-core';
import type * as React from 'react';

/** Field-level validators forwarded to form.Field */
interface FieldValidatorConfig {
  /** Sync validator — runs on every value change. Accepts a function or Zod schema. */
  onChange?: unknown;
  /** Async validator — runs on value change (debounced). */
  onChangeAsync?: unknown;
  /** Debounce (ms) for onChangeAsync. */
  onChangeAsyncDebounceMs?: number;
  /** Re-run onChange/onChangeAsync when these other fields change (linked validation). */
  onChangeListenTo?: string[];
  /** Sync validator — runs when the field loses focus. Accepts a function or Zod schema. */
  onBlur?: unknown;
  /** Async validator — runs on blur. */
  onBlurAsync?: unknown;
  /** Debounce (ms) for onBlurAsync. */
  onBlurAsyncDebounceMs?: number;
  /** Re-run onBlur/onBlurAsync when these other fields blur. */
  onBlurListenTo?: string[];
  /** Sync validator — runs on form submission. */
  onSubmit?: unknown;
  /** Async validator — runs on form submission. */
  onSubmitAsync?: unknown;
  /** Sync validator — runs on field mount. */
  onMount?: unknown;
}

/** Field-level side-effect listeners forwarded to form.Field */
interface FieldListenerConfig {
  /** Fires after the field value changes. Use for side effects (e.g., resetting dependent fields). */
  onChange?: (props: { value: unknown; fieldApi: AnyFieldApi }) => void;
  /** Debounce (ms) for the onChange listener. */
  onChangeDebounceMs?: number;
  /** Fires when the field loses focus. */
  onBlur?: (props: { value: unknown; fieldApi: AnyFieldApi }) => void;
  /** Debounce (ms) for the onBlur listener. */
  onBlurDebounceMs?: number;
  /** Fires when the field mounts. */
  onMount?: (props: { value: unknown; fieldApi: AnyFieldApi }) => void;
  /** Fires on form submission. */
  onSubmit?: (props: { value: unknown; fieldApi: AnyFieldApi }) => void;
}

/**
 * Configuration forwarded to TanStack Form's form.Field component.
 * Use with createFormField composed components (FormTextField, etc.)
 * to enable field-level validation, async validation, and side-effect listeners.
 *
 * For type-safe field names, use form.AppField render-prop pattern instead.
 */
interface FieldConfig {
  /** Field-level validators (onBlur, onChange, onSubmit + async variants). */
  validators?: FieldValidatorConfig;
  /** Default debounce (ms) for all async validators on this field. */
  asyncDebounceMs?: number;
  /** Side-effect listeners (onChange, onBlur, onMount, onSubmit). */
  listeners?: FieldListenerConfig;
  /** Set to 'array' for array fields (enables pushValue, removeValue, etc.). */
  mode?: 'value' | 'array';
  /** Default value for this field (useful for dynamically added fields). */
  defaultValue?: unknown;
}

/**
 * Narrows a composed field component's `name` prop to `DeepKeys<TValues>`.
 * Used internally by useFormFields and typedField.
 */
type WithTypedName<C, TValues> =
  C extends React.ComponentType<infer P>
    ? P extends { name: string }
      ? React.ComponentType<Omit<P, 'name'> & { name: DeepKeys<TValues> & string }>
      : C
    : C;

/**
 * Narrows any single composed field component's `name` prop to type-safe field paths.
 * Use for custom fields not included in useFormFields.
 *
 * @example
 * ```tsx
 * const narrow = typedField<MyFormValues>();
 * const TypedDatePicker = narrow(FormDatePickerField);
 * <TypedDatePicker name="birthDate" />  // ✅ type-safe
 * ```
 */
function typedField<TValues extends Record<string, unknown>>() {
  return function <C extends React.ComponentType<{ name: string }>>(
    Component: C
  ): WithTypedName<C, TValues> {
    return Component as WithTypedName<C, TValues>;
  };
}

export type { FieldConfig, FieldValidatorConfig, FieldListenerConfig, WithTypedName };
export { typedField };
