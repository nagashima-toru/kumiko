'use client';

import * as Radix from '@radix-ui/react-dropdown-menu';
import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import type { FC, MouseEventHandler, RefObject } from 'react';
import { classNames } from './classNames.js';
import { menuTriggers } from './menuTriggers.js';

/** メニューを開くボタンの要素。MenuTrigger が入れ、MenuContent が読む */
const TriggerContext = createContext<RefObject<HTMLButtonElement | null> | null>(null);

/** 後ろを隠さず、外を押したら閉じるだけにするので、Radix の `modal` は受け取らない */
export type MenuProps = Omit<Radix.DropdownMenuProps, 'modal' | 'dir'>;
export type MenuTriggerProps = Radix.DropdownMenuTriggerProps;
export type MenuContentProps = Omit<
  Radix.DropdownMenuContentProps,
  'asChild' | 'forceMount' | 'arrowPadding' | 'sticky' | 'hideWhenDetached'
>;
export type MenuSeparatorProps = Omit<Radix.DropdownMenuSeparatorProps, 'asChild'>;

export interface MenuItemProps extends Omit<Radix.DropdownMenuItemProps, 'textValue'> {
  /** 押したとき（Enter・Space も）に呼ぶ。メニューは閉じる */
  onSelect?: (event: Event) => void;
  /** 削除など、危険な操作の色にする。確かめの `Dialog` を挟む */
  danger?: boolean;
  /** 今は選べない項目にする */
  disabled?: boolean;
  /** リンクなど、子の要素を項目にする */
  asChild?: boolean;
}

/** 操作の一覧をまとめるメニュー。開閉の状態を持つ。アプリが持つときは `open` と `onOpenChange` を渡す */
export const Menu: FC<MenuProps> = (props) => {
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <TriggerContext.Provider value={triggerRef}>
      <Radix.Root {...props} modal={false} />
    </TriggerContext.Provider>
  );
};
/** 押すとメニューを開くボタン。`asChild` で `Button` を子に渡す */
export const MenuTrigger = forwardRef<HTMLButtonElement, MenuTriggerProps>(
  function MenuTrigger(props, ref) {
    const triggerRef = useContext(TriggerContext);
    useImperativeHandle(ref, () => triggerRef!.current!, [triggerRef]);
    return <Radix.Trigger {...props} ref={triggerRef} />;
  },
);

/** 開いている間だけ描く、メニューの面 */
const MenuPanel = forwardRef<HTMLDivElement, MenuContentProps>(function MenuPanel(props, ref) {
  const trigger = useContext(TriggerContext)?.current;
  const panelRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => panelRef.current!, []);
  useEffect(() => {
    if (trigger) menuTriggers.set(panelRef.current!, trigger);
  }, [trigger]);
  return (
    <Radix.Content
      // Radix は自分で作った id を指すので、アプリがボタンに付けた id に合わせる
      {...(trigger && { 'aria-labelledby': trigger.id })}
      {...props}
      ref={panelRef}
    />
  );
});

/** メニューの面。`MenuItem` を並べる */
export const MenuContent = forwardRef<HTMLDivElement, MenuContentProps>(function MenuContent(
  { align = 'start', sideOffset = 4, collisionPadding = 8, className, ...props },
  ref,
) {
  return (
    <Radix.Portal>
      <MenuPanel
        {...props}
        ref={ref}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={classNames('ds-menu', className)}
      />
    </Radix.Portal>
  );
});

/** メニューの 1 つの操作 */
export const MenuItem = forwardRef<HTMLDivElement, MenuItemProps>(function MenuItem(
  { danger = false, className, onClickCapture, onAuxClickCapture, ...props },
  ref,
) {
  // 無効でも、Radix はリンクの移動やアプリの onClick を止めない。子の処理より先に止める
  const guard =
    (handler?: MouseEventHandler<HTMLDivElement>): MouseEventHandler<HTMLDivElement> =>
    (event) => {
      if (!props.disabled) return handler?.(event);
      event.preventDefault();
      event.stopPropagation();
    };
  return (
    <Radix.Item
      {...props}
      onClickCapture={guard(onClickCapture)}
      onAuxClickCapture={guard(onAuxClickCapture)}
      ref={ref}
      className={classNames('ds-menu-item', danger ? 'ds-menu-item-danger' : undefined, className)}
    />
  );
});

/** 項目の間の区切り線。危険な操作を分けるときなどに使う */
export const MenuSeparator = forwardRef<HTMLDivElement, MenuSeparatorProps>(function MenuSeparator(
  { className, ...props },
  ref,
) {
  return (
    <Radix.Separator {...props} ref={ref} className={classNames('ds-menu-separator', className)} />
  );
});
