import { Slot } from '@radix-ui/react-slot';
import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { classNames } from './classNames.js';

export interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  /** 種類。`primary` は主操作で、1 つの場所に 1 つまで。`danger` は削除など危険な操作 */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  /** 大きさ。`sm` は表の中など密な所だけに使う */
  size?: 'md' | 'sm';
  /** リンクなど、子の要素にボタンの見た目を付ける */
  asChild?: boolean;
}

/** ボタン。form の中で意図せず送信しないよう、`type` の既定は `button` */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', asChild = false, type, className, ...props },
  ref,
) {
  const Component = asChild ? Slot : 'button';
  return (
    <Component
      {...props}
      ref={ref}
      // リンクの type は別の意味（行き先の形式）になるので、子の要素には既定を付けない
      type={type ?? (asChild ? undefined : 'button')}
      className={classNames('ds-button', `ds-button-${variant}`, `ds-button-${size}`, className)}
    />
  );
});
