'use client';

import * as Popover from '@radix-ui/react-popover';
import { useCombobox } from 'downshift';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { Field, useField } from './Field.js';
import type { FieldProps } from './Field.js';
import { setPopupOpener } from './popups.js';

export interface ComboboxOption {
  /** 選んだときの値。候補の中で重ねない */
  value: string;
  /** 候補に出す文字。絞り込みもこの文字で行う */
  label: string;
  /** 選べない候補にする */
  disabled?: boolean;
}

type InputProps = Omit<
  ComponentPropsWithoutRef<'input'>,
  keyof FieldProps | 'type' | 'role' | 'list' | 'value' | 'defaultValue' | 'onChange' | 'readOnly'
>;

export interface ComboboxProps extends FieldProps, InputProps {
  /** 候補。最初に全部渡す */
  options: readonly ComboboxOption[];
  /** 選んでいる候補の値。渡すとアプリが選択を持つ。選んでいないときは `null` */
  value?: string | null;
  /** 最初に選んでおく候補の値。選択は部品に任せる */
  defaultValue?: string | null;
  /** 候補を選んだとき（その値）と、文字を消したとき（`null`）に呼ぶ */
  onValueChange?: (value: string | null) => void;
  /** 当てはまる候補が無いときの文 */
  emptyText?: string;
}

const { stateChangeTypes: Change } = useCombobox;

/** 大文字と小文字、全角と半角をそろえる */
const normalize = (text: string) => text.normalize('NFKC').toLowerCase().trim();
const search = (options: readonly ComboboxOption[], text: string) =>
  options.filter((option) => normalize(option.label).includes(normalize(text)));

/**
 * 文字を入れて候補を絞り込み、1 つを選ぶ欄。候補に無い文字は決められない。
 * `className` は一番外の要素に、残りの props と `ref` は `input` に渡る
 */
export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(props, ref) {
  const { field, control } = useField(props);
  const {
    options,
    value,
    defaultValue = null,
    onValueChange,
    emptyText = '見つかりません',
    name,
    form,
    ...input
  } = control;
  const [ownValue, setOwnValue] = useState(defaultValue);
  const current = value === undefined ? ownValue : value;
  const selected = options.find((option) => option.value === current) ?? null;
  // 打っている間だけ文字を持つ。閉じたら捨て、選択の文字に戻す（文字と選択がずれないように）
  const [text, setText] = useState<string | null>(null);
  const items = search(options, text ?? '');
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inputRef.current!, []);

  const box = useCombobox<ComboboxOption>({
    items,
    inputId: field.id,
    inputValue: text ?? selected?.label ?? '',
    selectedItem: selected,
    itemToString: (item) => item?.label ?? '',
    itemToKey: (item) => item?.value,
    isItemDisabled: (item) => Boolean(item.disabled),
    getA11yStatusMessage: ({ isOpen }) => (isOpen && items.length === 0 ? emptyText : ''),
    onSelectedItemChange: ({ selectedItem }) => {
      const next = selectedItem?.value ?? null;
      setOwnValue(next);
      onValueChange?.(next);
    },
    onStateChange: ({ isOpen }) => {
      if (isOpen === false) setText(null);
    },
    stateReducer: ({ selectedItem, highlightedIndex, isOpen }, { type, changes }) => {
      switch (type) {
        case Change.InputChange: {
          const typed = changes.inputValue ?? '';
          const first = search(options, typed).findIndex((item) => !item.disabled);
          return {
            ...changes,
            highlightedIndex: normalize(typed) ? first : -1,
            selectedItem: typed ? selectedItem : null,
          };
        }
        // 開いているときに押しても閉じない（打った文字を直せるように）
        case Change.InputClick:
          return isOpen ? { ...changes, isOpen, highlightedIndex } : changes;
        // 今いる候補が無ければ、決めずに開いたままにする
        case Change.InputKeyDownEnter:
        case Change.InputKeyDownArrowUp:
          return isOpen && !changes.isOpen && !items[highlightedIndex]
            ? { ...changes, isOpen, selectedItem }
            : changes;
        // 閉じるだけで、選択は変えない
        case Change.InputBlur:
        case Change.InputKeyDownEscape:
          return { ...changes, selectedItem };
        default:
          return changes;
      }
    },
  });

  const { closeMenu } = box;
  useEffect(() => {
    if (input.disabled) closeMenu();
  }, [input.disabled, closeMenu]);

  return (
    <Field {...field}>
      <Popover.Root open={box.isOpen} onOpenChange={(open) => open || closeMenu()}>
        <Popover.Anchor asChild>
          <div className="ds-select">
            <input
              {...box.getInputProps({
                ...input,
                ref: inputRef,
                form,
                'aria-labelledby': input['aria-labelledby'],
                onChange: (event) => setText(event.currentTarget.value),
                onKeyDown: (event) => {
                  input.onKeyDown?.(event);
                  // 日本語の変換中の Esc や矢印は、変換のために使う
                  if (event.nativeEvent.isComposing || event.keyCode === 229)
                    Object.assign(event.nativeEvent, { preventDownshiftDefault: true });
                },
              })}
              className="ds-field-control ds-select-control"
            />
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">
              <path
                d="M5 8l5 5 5-5"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </Popover.Anchor>
        <Popover.Portal>
          <Popover.Content
            asChild
            align="start"
            // フォーカスは欄に残し、今いる候補が見える所まで一覧を送る
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              const list = event.currentTarget as HTMLElement;
              setPopupOpener(list, inputRef.current!);
              const item = list.querySelector<HTMLElement>('[data-highlighted]');
              if (item) list.scrollTop = item.offsetTop - list.clientHeight / 2;
            }}
            onCloseAutoFocus={(event) => event.preventDefault()}
            onInteractOutside={(event) => {
              if (event.target === inputRef.current) event.preventDefault();
            }}
          >
            <ul
              {...box.getMenuProps(
                {
                  'aria-label': field.label,
                  // 候補でない所を押しても、フォーカスを欄に残す
                  onMouseDown: (event) => event.preventDefault(),
                },
                { suppressRefError: true },
              )}
              className="ds-combobox-list"
            >
              {items.map((item, index) => (
                <li
                  key={item.value}
                  {...box.getItemProps({ item, index, 'aria-selected': item.value === current })}
                  className="ds-combobox-option"
                  data-highlighted={index === box.highlightedIndex || undefined}
                >
                  {item.label}
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">
                    <path d="M5 10.5l3.5 3.5L15 6.5" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </li>
              ))}
              {items.length === 0 && (
                <li role="presentation" className="ds-combobox-empty">
                  {emptyText}
                </li>
              )}
            </ul>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {name && (
        <input
          {...{
            type: 'hidden',
            name,
            form,
            value: selected?.value ?? '',
            disabled: input.disabled,
          }}
        />
      )}
    </Field>
  );
});
