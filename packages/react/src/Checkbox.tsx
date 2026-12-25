'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { classNames } from './classNames.js';

export interface CheckboxProps extends Omit<ComponentPropsWithoutRef<'input'>, 'type'> {
  /** 右に出すラベル。読み上げの名前になる。押しても切り替わる */
  label: string;
  /** ラベルを見た目だけ隠す（読み上げには残す）。表の行の選択に使う */
  labelHidden?: boolean;
  /** 一部だけ選んでいる状態。見た目と読み上げだけで、値は変えない */
  indeterminate?: boolean;
}

/** チェックボックス。`className` は一番外の要素に、残りの props と `ref` は `input` に渡る */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, labelHidden = false, indeterminate = false, className, onChange, ...props },
  ref,
) {
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inputRef.current!, []);

  // indeterminate は属性が無く、DOM のプロパティでしか付けられない
  useEffect(() => {
    inputRef.current!.indeterminate = indeterminate;
  });

  return (
    <label
      className={classNames('ds-checkbox', labelHidden ? 'ds-checkbox-bare' : undefined, className)}
    >
      <span className="ds-checkbox-box">
        <input
          {...props}
          ref={inputRef}
          type="checkbox"
          className="ds-checkbox-input"
          onChange={(event) => {
            // 押すとブラウザが外す。アプリの状態が変わらず描き直されないときのために、ここでも戻す
            event.currentTarget.indeterminate = indeterminate;
            onChange?.(event);
          }}
        />
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="M5 10.5l3.5 3.5L15 6.5" strokeWidth="2" strokeLinecap="round" />
          <path d="M5.5 10h9" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
      <span className={labelHidden ? 'ds-field-label-hidden' : undefined}>{label}</span>
    </label>
  );
});
