import {
  FormTextField,
  FormTextareaField,
  FormSelectField,
  FormCheckboxField,
  FormSwitchField,
  FormRadioGroupField,
  FormSliderField
} from '@/components/forms/fields';
import type { WithTypedName } from './form-context';

/**
 * Returns all composed field components with type-safe `name` props.
 * Pass your form's value type (or `z.infer<typeof schema>`) to narrow names.
 *
 * @example
 * ```tsx
 * type FormValues = z.infer<typeof mySchema>;
 * const form = useAppForm({ defaultValues: {...} as FormValues, ... });
 * const { FormTextField, FormSelectField } = useFormFields<FormValues>();
 *
 * <FormTextField name="email" />  // ✅ autocomplete + type check
 * <FormTextField name="typo" />   // ❌ TypeScript error!
 * ```
 */
function useFormFields<TValues extends Record<string, unknown>>() {
  type Typed<C> = WithTypedName<C, TValues>;
  return {
    FormTextField: FormTextField as unknown as Typed<typeof FormTextField>,
    FormTextareaField: FormTextareaField as unknown as Typed<typeof FormTextareaField>,
    FormSelectField: FormSelectField as unknown as Typed<typeof FormSelectField>,
    FormCheckboxField: FormCheckboxField as unknown as Typed<typeof FormCheckboxField>,
    FormSwitchField: FormSwitchField as unknown as Typed<typeof FormSwitchField>,
    FormRadioGroupField: FormRadioGroupField as unknown as Typed<typeof FormRadioGroupField>,
    FormSliderField: FormSliderField as unknown as Typed<typeof FormSliderField>
  };
}

export { useFormFields };
