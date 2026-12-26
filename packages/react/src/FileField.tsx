import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { Field, useField } from './Field.js';
import type { FieldProps } from './Field.js';

export interface FileFieldProps
  extends
    FieldProps,
    Omit<
      ComponentPropsWithoutRef<'input'>,
      keyof FieldProps | 'type' | 'value' | 'defaultValue' | 'readOnly' | 'placeholder'
    > {}

/** ファイルを選ぶ欄。`className` は一番外の要素に、残りの props と `ref` は `input` に渡る */
export const FileField = forwardRef<HTMLInputElement, FileFieldProps>(
  function FileField(props, ref) {
    const { field, control } = useField(props);
    return (
      <Field {...field}>
        <input {...control} ref={ref} type="file" className="ds-field-control ds-file-control" />
      </Field>
    );
  },
);
