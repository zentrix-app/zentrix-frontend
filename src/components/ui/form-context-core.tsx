// Contexts + enhanced useFieldContext. Must not import tanstack-form or fields/*.

import { createFormHookContexts, useStore } from '@tanstack/react-form';
import * as React from 'react';

export const {
  fieldContext,
  formContext,
  useFieldContext: _useFieldContext,
  useFormContext
} = createFormHookContexts();

type FormItemContextValue = {
  id: string;
};

export const FormItemContext = React.createContext<FormItemContextValue>(
  {} as FormItemContextValue
);

// ---------------------------------------------------------------------------
// 2. Enhanced useFieldContext
// ---------------------------------------------------------------------------

export const useFieldContext = () => {
  const { id } = React.useContext(FormItemContext);
  const fieldCtx = _useFieldContext();

  if (!fieldCtx) {
    throw new Error('useFieldContext should be used within <AppField>');
  }

  const { name, store, ...rest } = fieldCtx;
  const errors = useStore(store, (state) => state.meta.errors);

  return {
    id,
    name,
    formItemId: `${id}-form-item`,
    formDescriptionId: `${id}-form-item-description`,
    formMessageId: `${id}-form-item-message`,
    errors,
    store,
    ...rest
  };
};
