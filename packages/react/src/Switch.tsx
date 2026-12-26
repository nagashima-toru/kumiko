import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { Choice } from './Choice.js';
import type { ChoiceProps } from './Choice.js';

export interface SwitchProps
  extends
    ChoiceProps,
    Omit<ComponentPropsWithoutRef<'input'>, keyof ChoiceProps | 'type' | 'role'> {
  /** ラベルを見た目だけ隠す（読み上げには残す）。何の設定かが、見れば分かる所だけに使う */
  labelHidden?: boolean;
}

/** 押すとすぐに効く設定のオン・オフ。`className` は一番外の要素に、残りの props と `ref` は `input` に渡る */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { label, labelHidden, className, ...props },
  ref,
) {
  return (
    <Choice label={label} labelHidden={labelHidden} className={className}>
      <input
        {...props}
        ref={ref}
        type="checkbox"
        role="switch"
        className="ds-choice-input ds-switch-input"
      />
      <svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
        <circle cx="6" cy="6" r="6" />
      </svg>
    </Choice>
  );
});
