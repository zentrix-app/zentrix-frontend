import type { AnyFieldApi } from '@tanstack/form-core';
import * as React from 'react';
import { fieldContext, useFormContext } from './form-context-core';
import type { FieldConfig, FieldListenerConfig, FieldValidatorConfig } from './form-field-types';

type FormFieldSlot = React.ComponentType<{
  name: string;
  validators?: FieldValidatorConfig;
  asyncDebounceMs?: number;
  listeners?: FieldListenerConfig;
  mode?: 'value' | 'array';
  defaultValue?: unknown;
  children: (fieldApi: AnyFieldApi) => React.ReactNode;
}>;

function createFormField<P extends object>(FieldComponent: React.ComponentType<P>) {
  function ComposedFormField({
    name,
    validators,
    asyncDebounceMs,
    listeners,
    mode,
    defaultValue,
    ...props
  }: { name: string } & FieldConfig &
    Omit<P, 'name' | 'validators' | 'asyncDebounceMs' | 'listeners' | 'mode' | 'defaultValue'>) {
    const form = useFormContext();
    const FieldSlot = form.Field as unknown as FormFieldSlot;
    return (
      <FieldSlot
        name={name}
        validators={validators}
        asyncDebounceMs={asyncDebounceMs}
        listeners={listeners}
        mode={mode}
        defaultValue={defaultValue}
      >
        {(fieldApi) => (
          <fieldContext.Provider value={fieldApi}>
            <FieldComponent {...(props as unknown as P)} />
          </fieldContext.Provider>
        )}
      </FieldSlot>
    );
  }
  ComposedFormField.displayName = `FormField(${FieldComponent.displayName || FieldComponent.name})`;
  return ComposedFormField;
}

export { createFormField };
