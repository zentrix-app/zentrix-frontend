import React from 'react';
import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  FormErrors,
  FormField,
  FormFieldSet,
  createFormField,
  scrollToFirstError,
  typedField,
  useAppForm,
  useFormFields
} from '@/components/ui/tanstack-form';
import * as formContext from '@/components/ui/form-context';
import { FieldError, FieldLabel, FieldSet, fieldVariants } from '@/components/ui/field';

function NamelessProbe() {
  return null;
}

function NamedProbe(_: { name: string }) {
  return null;
}

const DEFAULT_EMAIL = 'a@b.co';
const FIELD_LABEL = 'Email';

function Harness({ children }: { children?: React.ReactNode }) {
  const form = useAppForm({ defaultValues: { email: DEFAULT_EMAIL } });
  return (
    <form.AppForm>
      <form.Form>
        <form.TextField name='email' label={FIELD_LABEL} description='We never share it' />
        {children}
        <form.SubmitButton>Send</form.SubmitButton>
      </form.Form>
    </form.AppForm>
  );
}

describe('form-context / tanstack-form characterization', () => {
  it('keeps the public export surface', () => {
    for (const key of [
      'fieldContext',
      'formContext',
      'useFieldContext',
      'useFormContext',
      'createFormField',
      'typedField',
      'revalidateLogic',
      'scrollToFirstError',
      'FormFieldSet',
      'FormField',
      'FormFieldError',
      'FormErrors'
    ]) {
      expect(typeof (formContext as Record<string, unknown>)[key]).not.toBe('undefined');
    }
    expect(typeof useFormFields).toBe('function');
    expect(typeof createFormField).toBe('function');
    expect(typeof typedField).toBe('function');
    expect(typeof scrollToFirstError).toBe('function');
    expect(typeof FormField).toBe('function');
    expect(typeof FormFieldSet).toBe('function');
    expect(typeof FormErrors).toBe('function');
  });

  it('renders a composed text field wired through useAppForm', () => {
    const html = renderToStaticMarkup(<Harness />);
    expect(html).toContain('<form');
    expect(html).toContain('noValidate');
    expect(html).toContain('mx-auto flex w-full flex-col gap-2 p-2 md:p-5');
    expect(html).toContain(FIELD_LABEL);
    expect(html).toContain('id="email"');
    expect(html).toContain(`value="${DEFAULT_EMAIL}"`);
    expect(html).toContain('data-slot="field-description"');
    expect(html).toContain('type="submit"');
    expect(html).not.toContain('data-slot="form-message"');
    expect(html).not.toContain('role="alert"');
  });

  it('renders FormErrors as nothing without form-level errors', () => {
    const html = renderToStaticMarkup(
      <Harness>
        <FormErrors />
      </Harness>
    );
    expect(html).not.toContain('role="alert"');
  });

  it('createFormField sets a display name', () => {
    expect(createFormField(NamelessProbe).displayName).toBe('FormField(NamelessProbe)');
  });

  it('typedField returns the same component', () => {
    expect(typedField<{ a: string }>()(NamedProbe)).toBe(NamedProbe);
  });

  it('base ui field primitives render slots and variants', () => {
    const html = renderToStaticMarkup(
      <FieldSet>
        <FieldLabel>Name</FieldLabel>
        <FieldError errors={['Required', { message: 'Required' }, { message: 'Too short' }]} />
      </FieldSet>
    );
    expect(html).toContain('data-slot="field-set"');
    expect(html).toContain('data-slot="field-label"');
    expect(html).toContain('role="alert"');
    expect(html).toContain('<li>Required</li>');
    expect(html).toContain('<li>Too short</li>');
    expect(fieldVariants({ orientation: 'horizontal' })).toContain('flex-row');
    expect(renderToStaticMarkup(<FieldError errors={['Only']} />)).toContain('>Only<');
    expect(renderToStaticMarkup(<FieldError />)).toBe('');
  });
});
