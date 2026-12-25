import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { Field, useField } from './Field.js';
import type { FieldProps } from './Field.js';

export interface TextAreaProps
  extends FieldProps, Omit<ComponentPropsWithoutRef<'textarea'>, keyof FieldProps> {}

/** 複数行の入力欄。`className` は一番外の要素に、残りの props と `ref` は `textarea` に渡る */
export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { rows = 3, ...props },
  ref,
) {
  const { field, control } = useField(props);
  return (
    <Field {...field}>
      <textarea {...control} rows={rows} ref={ref} className="ds-field-control ds-text-area" />
    </Field>
  );
});
