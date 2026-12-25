import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { Field, useField } from './Field.js';
import type { FieldProps } from './Field.js';

export interface TextFieldProps
  extends FieldProps, Omit<ComponentPropsWithoutRef<'input'>, keyof FieldProps | 'type'> {
  /** 文字を入れる種類だけ */
  type?: 'text' | 'email' | 'tel' | 'url' | 'password' | 'search' | 'number';
}

/** 1 行の入力欄。`className` は一番外の要素に、残りの props と `ref` は `input` に渡る */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(props, ref) {
    const { field, control } = useField(props);
    return (
      <Field {...field}>
        <input {...control} ref={ref} className="ds-field-control" />
      </Field>
    );
  },
);
