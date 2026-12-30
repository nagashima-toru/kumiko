'use client';

import * as Popover from '@radix-ui/react-popover';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { Calendar } from './Calendar.js';
import { formatDate, inRange, parseDate } from './dates.js';
import { Field, useField } from './Field.js';
import type { FieldProps } from './Field.js';
import { setPopupOpener } from './popups.js';

type InputProps = Omit<
  ComponentPropsWithoutRef<'input'>,
  | keyof FieldProps
  | ('type' | 'role' | 'list' | 'value' | 'defaultValue' | 'onChange' | 'readOnly' | 'min' | 'max')
>;

export interface DateFieldProps extends FieldProps, InputProps {
  /** 日付。`2026-12-26` の形の文字。渡すとアプリが値を持つ。無いときは `null` */
  value?: string | null;
  /** 最初の日付。値は部品に任せる */
  defaultValue?: string | null;
  /** 日付が決まったとき（その日付）と、消したときや誤った日付のとき（`null`）に呼ぶ */
  onValueChange?: (value: string | null) => void;
  /** 選べる最初の日。`2026-12-26` の形の文字 */
  min?: string;
  /** 選べる最後の日。`2026-12-26` の形の文字 */
  max?: string;
  /** カレンダーの週の始まり。`0` は日曜、`1` は月曜 */
  weekStartsOn?: 0 | 1;
  /** 無い日付や、選べる範囲の外の日付を打ったときの文。渡さなければ、部品が文を出す。`error` より先に出す */
  invalidText?: string;
}

function explain(iso: string | null, min?: string, max?: string) {
  if (!iso) return '日付を 2026/12/26 の形で入れてください';
  if (min && max) return `${formatDate(min)} から ${formatDate(max)} までの日付を入れてください`;
  return min
    ? `${formatDate(min)} 以降の日付を入れてください`
    : `${formatDate(max!)} 以前の日付を入れてください`;
}

/**
 * 日付の欄。直接打つか、カレンダーから選ぶ。
 * `className` は一番外の要素に、残りの props と `ref` は `input` に渡る
 */
export const DateField = forwardRef<HTMLInputElement, DateFieldProps>(
  function DateField(props, ref) {
    const {
      value,
      defaultValue = null,
      onValueChange,
      min,
      max,
      weekStartsOn = 0,
      invalidText,
      name,
      form,
      ...rest
    } = props;
    const [ownValue, setOwnValue] = useState(defaultValue);
    // 形の違う値は、無いものとして扱う
    const current = parseDate((value === undefined ? ownValue : value) ?? '');
    // 打っている間と、誤った日付のまま離れた（left）あとだけ、文字を持つ
    const [text, setText] = useState<string | null>(null);
    const [left, setLeft] = useState(false);
    const typed = parseDate(text ?? '');
    const valid = !text?.trim() || (typed !== null && inRange(typed, min, max));
    const problem = left && !valid ? (invalidText ?? explain(typed, min, max)) : '';
    const [open, setOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    useImperativeHandle(ref, () => inputRef.current!, []);
    // 文字を打ち始めたら、アプリの error（「入れてください」など）は当てはまらないので出さない
    const error = text?.trim() ? problem : rest.error;
    const { field, control: input } = useField({ ...rest, error });

    const commit = (next: string | null) => {
      if (next === current) return;
      setOwnValue(next);
      onValueChange?.(next);
    };
    const settle = () => {
      if (text === null || left) return;
      commit(valid ? typed : null);
      if (valid) setText(null);
      else setLeft(true);
    };

    // 誤った日付のまま、フォームが送られないようにする
    useEffect(() => inputRef.current!.setCustomValidity(problem), [problem]);
    // アプリが新しい日付を入れたら、残した文字よりそちらを出す
    useEffect(() => {
      if (current) setText(null);
      if (current) setLeft(false);
    }, [current]);
    // min や max が変わって、残した文字が正しい日付になった
    useEffect(() => {
      if (!left || !typed || !valid || current) return;
      setText(null);
      setLeft(false);
      commit(typed);
    }, [valid]);
    useEffect(() => {
      if (input.disabled) setOpen(false);
    }, [input.disabled]);

    return (
      <Field {...field}>
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Anchor asChild>
            <div className="ds-date">
              <input
                placeholder="年/月/日"
                autoComplete="off"
                {...input}
                ref={inputRef}
                form={form}
                className="ds-field-control ds-date-control"
                value={text ?? (current ? formatDate(current) : '')}
                onChange={(event) => {
                  setText(event.target.value);
                  setLeft(false);
                }}
                onBlur={(event) => {
                  settle();
                  input.onBlur?.(event);
                }}
                onKeyDown={(event) => {
                  // Safari は、変換を確定する Enter を isComposing なしの 229 で知らせる
                  const composing = event.nativeEvent.isComposing || event.keyCode === 229;
                  if (event.key === 'Enter' && !composing) settle();
                  input.onKeyDown?.(event);
                }}
              />
              <Popover.Trigger
                ref={triggerRef}
                className="ds-date-trigger"
                disabled={input.disabled}
                aria-label={`${field.label}のカレンダーを開く`}
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">
                  <path
                    d="M3 5.5h14v11H3zM3 9h14M7 3v4M13 3v4"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Popover.Trigger>
            </div>
          </Popover.Anchor>
          <Popover.Portal>
            <Popover.Content
              align="start"
              className="ds-date-popover"
              aria-label={`${field.label}のカレンダー`}
              onOpenAutoFocus={(event) => {
                event.preventDefault();
                const popover = event.currentTarget as HTMLElement;
                setPopupOpener(popover, triggerRef.current!);
                const day = popover.querySelector<HTMLElement>('td [tabindex="0"]');
                day?.focus();
                // 低い画面では、位置が決まったあとに高さが縮む
                requestAnimationFrame(() => day?.scrollIntoView?.({ block: 'nearest' }));
              }}
            >
              <Calendar
                {...{ value: current, min, max, weekStartsOn }}
                onSelect={(iso) => {
                  commit(iso);
                  setText(null);
                  setLeft(false);
                  setOpen(false);
                }}
              />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        {name && (
          <input
            {...{ type: 'hidden', name, form, value: current ?? '', disabled: input.disabled }}
          />
        )}
      </Field>
    );
  },
);
