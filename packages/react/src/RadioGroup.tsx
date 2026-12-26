'use client';

import { createContext, forwardRef, useContext } from 'react';
import type { ChangeEventHandler, ComponentPropsWithoutRef } from 'react';
import { Choice } from './Choice.js';
import type { ChoiceProps } from './Choice.js';
import { Field, useField } from './Field.js';
import type { FieldProps } from './Field.js';

interface GroupState {
  /** 選んでいる候補の値。渡すとアプリが選択を持つ */
  value?: string;
  /** 最初に選んでおく候補の値。選択は部品に任せる */
  defaultValue?: string;
  /** 候補を選んだときに呼ぶ。選んだ値は `e.target.value` */
  onChange?: ChangeEventHandler<HTMLInputElement>;
  /** フォームで送る名前。渡さなければ自動で作る */
  name?: string;
  /** どれか 1 つを必ず選ばせる */
  required?: boolean;
  /** すべての候補を無効にする */
  disabled?: boolean;
}

export interface RadioGroupProps
  extends
    FieldProps,
    GroupState,
    Omit<ComponentPropsWithoutRef<'div'>, keyof FieldProps | keyof GroupState | 'role'> {}

const GroupContext = createContext<GroupState | null>(null);

/** 少ない候補から 1 つを選ぶ。候補は `Radio` を子に渡す。`className`・残りの props・`ref` は一番外の要素に渡る */
export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(
  function RadioGroup(props, ref) {
    const { field, control } = useField(props);
    const { value, defaultValue, onChange, name, required, disabled, children, ...rest } = control;
    const group = { value, defaultValue, onChange, name: name ?? field.id, required, disabled };
    return (
      <Field
        {...field}
        group={{
          'aria-required': required,
          'aria-disabled': disabled,
          ...rest,
          ref,
          role: 'radiogroup',
        }}
      >
        <GroupContext.Provider value={group}>{children}</GroupContext.Provider>
      </Field>
    );
  },
);

export interface RadioProps
  extends
    Omit<ChoiceProps, 'labelHidden'>,
    Omit<
      ComponentPropsWithoutRef<'input'>,
      keyof ChoiceProps | 'type' | 'name' | 'checked' | 'defaultChecked' | 'value'
    > {
  /** 選んだときの値。同じ `RadioGroup` の中で重ねない */
  value: string;
}

/** `RadioGroup` の候補。`className` は一番外の要素に、残りの props と `ref` は `input` に渡る */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { label, className, value, disabled, onChange, ...props },
  ref,
) {
  const group = useContext(GroupContext);
  if (!group) throw new Error('Radio は RadioGroup の中で使う');
  // アプリが選択を持つときは checked、部品に任せるときは defaultChecked だけを渡す
  const selected =
    group.value === undefined
      ? { defaultChecked: group.defaultValue === value }
      : { checked: group.value === value };
  return (
    <Choice label={label} className={className}>
      <input
        required={group.required}
        {...props}
        {...selected}
        ref={ref}
        type="radio"
        name={group.name}
        value={value}
        disabled={group.disabled || disabled}
        className="ds-choice-input ds-radio-input"
        onChange={(event) => {
          onChange?.(event);
          group.onChange?.(event);
        }}
      />
      <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <circle cx="10" cy="10" r="4" />
      </svg>
    </Choice>
  );
});
