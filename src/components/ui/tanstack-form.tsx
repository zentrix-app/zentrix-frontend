/**
 * tanstack-form.tsx — Main entry point for the form system.
 *
 * Provides useAppForm, useFormFields, Form, SubmitButton, StepButton,
 * withForm, and withFieldGroup. See docs/forms.md for full usage guide.
 */

import { createFormHook } from '@tanstack/react-form';
import {
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldTitle
} from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import {
  TextField,
  TextareaField,
  SelectField,
  CheckboxField,
  SwitchField,
  RadioGroupField,
  SliderField,
  FormTextField,
  FormTextareaField,
  FormSelectField,
  FormCheckboxField,
  FormSwitchField,
  FormRadioGroupField,
  FormSliderField
} from '@/components/forms/fields';
import { fieldContext, formContext, FormFieldSet, FormField, FormFieldError } from './form-context';
import { Form, SubmitButton, StepButton } from './form-actions';

// ---------------------------------------------------------------------------
// Hook creation
// ---------------------------------------------------------------------------

const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    // Structural (for custom fields via AppField escape hatch)
    Field: FormField,
    FieldError: FormFieldError,
    FieldSet: FormFieldSet,
    FieldContent,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSeparator,
    FieldTitle,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    // Base field components (for AppField render-prop pattern)
    TextField,
    TextareaField,
    SelectField,
    CheckboxField,
    SwitchField,
    RadioGroupField,
    SliderField
  },
  formComponents: {
    // Layout & actions
    Form,
    SubmitButton,
    StepButton,
    FieldLegend,
    FieldDescription,
    FieldSeparator,
    // Composed field components (flat API — convenience pattern)
    // These allow form.TextField, form.SelectField, etc.
    // For type-safe field names, use form.AppField render-prop instead.
    TextField: FormTextField,
    TextareaField: FormTextareaField,
    SelectField: FormSelectField,
    CheckboxField: FormCheckboxField,
    SwitchField: FormSwitchField,
    RadioGroupField: FormRadioGroupField,
    SliderField: FormSliderField
  }
});

export { useAppForm, withForm, withFieldGroup };
export { useFormFields } from './use-form-fields';

export type {
  FieldConfig,
  FieldValidatorConfig,
  FieldListenerConfig,
  WithTypedName
} from './form-context';

export {
  createFormField,
  typedField,
  revalidateLogic,
  scrollToFirstError,
  useFieldContext,
  useFormContext,
  FormFieldSet,
  FormField,
  FormFieldError,
  FormErrors
} from './form-context';
