import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { Field, useField } from './Field.js';
import type { FieldProps } from './Field.js';

/** 1 つを選ぶ欄だけにするので、`multiple` と `size` は受け取らない */
export interface SelectProps
  extends
    FieldProps,
    Omit<ComponentPropsWithoutRef<'select'>, keyof FieldProps | 'multiple' | 'size'> {}

/**
 * 決まった候補から 1 つを選ぶ欄。候補は `option` を子に渡す。
 * `className` は一番外の要素に、残りの props と `ref` は `select` に渡る
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(props, ref) {
  const { field, control } = useField(props);
  return (
    <Field {...field}>
      <div className="ds-select">
        <select {...control} ref={ref} className="ds-field-control ds-select-control" />
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="M5 8l5 5 5-5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </Field>
  );
});
