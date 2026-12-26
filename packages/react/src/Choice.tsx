import type { ReactNode } from 'react';
import { classNames } from './classNames.js';

export interface ChoiceProps {
  /** 右に出すラベル。読み上げの名前になる。押しても切り替わる */
  label: string;
  /** ラベルを見た目だけ隠す（読み上げには残す）。表の行の選択に使う */
  labelHidden?: boolean;
  /** 一番外の要素に付けるクラス名 */
  className?: string;
}

/** 印とラベルを横に並べる部品に共通の枠（index.ts からは出さない）。children は `input` と、その上に重ねる印 */
export function Choice({
  label,
  labelHidden = false,
  className,
  children,
}: ChoiceProps & { children: ReactNode }) {
  return (
    <label
      className={classNames('ds-choice', labelHidden ? 'ds-choice-bare' : undefined, className)}
    >
      <span className="ds-choice-box">{children}</span>
      <span className={labelHidden ? 'ds-field-label-hidden' : undefined}>{label}</span>
    </label>
  );
}
