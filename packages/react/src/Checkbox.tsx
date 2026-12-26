'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { Choice } from './Choice.js';
import type { ChoiceProps } from './Choice.js';

export interface CheckboxProps
  extends ChoiceProps, Omit<ComponentPropsWithoutRef<'input'>, keyof ChoiceProps | 'type'> {
  /** 一部だけ選んでいる状態。見た目と読み上げだけで、値は変えない */
  indeterminate?: boolean;
}

/** チェックボックス。`className` は一番外の要素に、残りの props と `ref` は `input` に渡る */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, labelHidden, indeterminate = false, className, onClick, ...props },
  ref,
) {
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inputRef.current!, []);

  // indeterminate は属性が無く、DOM のプロパティでしか付けられない
  useEffect(() => {
    inputRef.current!.indeterminate = indeterminate;
  });

  return (
    <Choice label={label} labelHidden={labelHidden} className={className}>
      <input
        {...props}
        ref={inputRef}
        type="checkbox"
        className="ds-choice-input ds-checkbox-input"
        onClick={(event) => {
          // 押すとブラウザが外す。アプリの状態が変わらず描き直されないときのために、ここでも戻す
          event.currentTarget.indeterminate = indeterminate;
          onClick?.(event);
        }}
      />
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="M5 10.5l3.5 3.5L15 6.5" strokeWidth="2" strokeLinecap="round" />
        <path d="M5.5 10h9" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </Choice>
  );
});
