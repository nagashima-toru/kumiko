'use client';

import * as Radix from '@radix-ui/react-dialog';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useInsertionEffect,
  useRef,
  useState,
} from 'react';
import type { ComponentPropsWithoutRef, FC, MutableRefObject, ReactNode } from 'react';
import { classNames } from './classNames.js';
import { menuTriggers } from './menuTriggers.js';

/** 開いている間は後ろを必ず使えなくするので、Radix の `modal` は受け取らない */
export type DialogProps = Omit<Radix.DialogProps, 'modal'>;
export type DialogTriggerProps = Radix.DialogTriggerProps;
export type DialogCloseProps = Radix.DialogCloseProps;
export type DialogBodyProps = ComponentPropsWithoutRef<'div'>;
export type DialogFooterProps = ComponentPropsWithoutRef<'div'>;

export interface DialogContentProps extends Omit<
  Radix.DialogContentProps,
  'title' | 'asChild' | 'forceMount'
> {
  /** 見出し。読み上げの名前になる */
  title: string;
  /** 見出しの下の補足。読み上げの説明になる */
  description?: ReactNode;
  /** 幅の上限 */
  size?: 'sm' | 'md' | 'lg';
  /** 右上の閉じるボタンの読み上げの名前 */
  closeLabel?: string;
}

/** 開閉の状態を持つ。アプリが持つときは `open` と `onOpenChange` を渡す */
export const Dialog: FC<DialogProps> = Radix.Dialog;
/** 押すとダイアログを開くボタン */
export const DialogTrigger = Radix.DialogTrigger;
/** 押すとダイアログを閉じるボタン。`DialogContent` の中に置く */
export const DialogClose = Radix.DialogClose;

/**
 * 開く直前にフォーカスのあった要素を控える。
 * autoFocus の要素には layout effect と同じ段階でフォーカスが移るので、それより前に走る insertion effect で読む
 */
function OpenerKeeper({ openerRef }: { openerRef: MutableRefObject<Element | null> }) {
  useInsertionEffect(() => {
    const active = document.activeElement;
    // メニューの項目から開いたときは、項目は閉じると消えるので、メニューを開いたボタンを控える
    const menu = active?.closest('.ds-menu');
    openerRef.current = (menu && menuTriggers.get(menu)) ?? active;
  }, [openerRef]);
  return null;
}

/**
 * 押し始めに開いていたメニューのボタンを控える。
 * ダイアログが外側を押されたと知るのはクリックのときで、メニューはその前に閉じているため
 */
function MenuWatcher({ openMenuRef }: { openMenuRef: MutableRefObject<HTMLElement | null> }) {
  useEffect(() => {
    const watch = () => {
      const menu = document.querySelector('.ds-menu');
      openMenuRef.current = (menu && menuTriggers.get(menu)) ?? null;
    };
    window.addEventListener('pointerdown', watch, true);
    return () => window.removeEventListener('pointerdown', watch, true);
  }, [openMenuRef]);
  return null;
}

/** ダイアログの面。覆い・見出し・閉じるボタンも出す */
export const DialogContent = forwardRef<HTMLDivElement, DialogContentProps>(function DialogContent(
  {
    title,
    description,
    size = 'md',
    closeLabel = '閉じる',
    className,
    onCloseAutoFocus,
    onPointerDownOutside,
    children,
    ...props
  },
  ref,
) {
  const openerRef = useRef<Element | null>(null);
  const openMenuRef = useRef<HTMLElement | null>(null);

  return (
    <Radix.DialogPortal>
      <Radix.DialogOverlay className="ds-dialog-overlay" />
      <Radix.DialogContent
        {...props}
        ref={ref}
        className={classNames('ds-dialog', `ds-dialog-${size}`, className)}
        onPointerDownOutside={(event) => {
          onPointerDownOutside?.(event);
          // 中のメニューが開いている間は、覆いを押してもメニューだけを閉じ、フォーカスをそのボタンに戻す
          if (!openMenuRef.current) return;
          event.preventDefault();
          openMenuRef.current.focus();
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event);
          const opener = openerRef.current;
          if (event.defaultPrevented || opener === document.body) return;
          if (!(opener instanceof HTMLElement || opener instanceof SVGElement)) return;
          opener.focus();
          // 次のときは止めず、DialogTrigger があればそこに戻す Radix の動きに続ける
          // - 戻せなかった（要素が消えた・無効になった）
          // - 控えたのがトリガーを囲む要素だった（Safari は押したボタンにフォーカスを移さない）
          const wrapsTrigger = opener.querySelector('[aria-haspopup="dialog"]') !== null;
          if (document.activeElement === opener && !wrapsTrigger) event.preventDefault();
        }}
      >
        <OpenerKeeper openerRef={openerRef} />
        <MenuWatcher openMenuRef={openMenuRef} />
        <div className="ds-dialog-header">
          <Radix.DialogTitle className="ds-dialog-title">{title}</Radix.DialogTitle>
          <Radix.DialogClose className="ds-dialog-close" aria-label={closeLabel}>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </Radix.DialogClose>
          {description && (
            <Radix.DialogDescription className="ds-dialog-description">
              {description}
            </Radix.DialogDescription>
          )}
        </div>
        {children}
      </Radix.DialogContent>
    </Radix.DialogPortal>
  );
});

/** 長くなりうる中身。画面に収まらないとき、見出しと `DialogFooter` を残してここだけを送る */
export const DialogBody = forwardRef<HTMLDivElement, DialogBodyProps>(function DialogBody(
  { className, ...props },
  ref,
) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);
  useImperativeHandle(ref, () => bodyRef.current!, []);

  // 中に押せる要素が無くてもキーボードで送れるよう、送れる間だけフォーカスを受ける（WCAG 2.1.1）
  useEffect(() => {
    const body = bodyRef.current;
    if (!body || typeof ResizeObserver === 'undefined') return;
    const measure = () =>
      setScrollable(body.scrollHeight > body.clientHeight || body.scrollWidth > body.clientWidth);
    const resize = new ResizeObserver(measure);
    resize.observe(body);
    // 枠の大きさが変わらないまま、中身だけが増減することもある
    const mutation = new MutationObserver(measure);
    mutation.observe(body, { childList: true, characterData: true, subtree: true });
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, []);

  return (
    <div
      tabIndex={scrollable ? 0 : undefined}
      {...props}
      ref={bodyRef}
      className={classNames('ds-dialog-body', className)}
    />
  );
});

/** 操作のボタンの並び。右寄せなので、主操作を最後に書く */
export const DialogFooter = forwardRef<HTMLDivElement, DialogFooterProps>(function DialogFooter(
  { className, ...props },
  ref,
) {
  return <div {...props} ref={ref} className={classNames('ds-dialog-footer', className)} />;
});
