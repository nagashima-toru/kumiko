'use client';

import { forwardRef, useEffect, useRef, useState } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { classNames } from './classNames.js';

export interface TableProps extends Omit<ComponentPropsWithoutRef<'table'>, 'aria-label'> {
  /** 表の名前。読み上げに使い、画面には出さない */
  label: string;
}

/**
 * 表。幅が足りないときは、表だけを横に送れる。
 * `className` は一番外の要素に、残りの props と `ref` は `table` に渡る
 */
export const Table = forwardRef<HTMLTableElement, TableProps>(function Table(
  { label, className, ...props },
  ref,
) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);

  // はみ出しているときだけ、キーボードでも横に送れるようにする
  useEffect(() => {
    const box = scrollRef.current!;
    // jsdom など、ResizeObserver の無い環境でも描けるようにする
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setScrollable(box.scrollWidth > box.clientWidth));
    observer.observe(box);
    observer.observe(box.firstElementChild!);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={scrollRef}
      className={classNames('ds-table-scroll', className)}
      {...(scrollable ? { role: 'region', tabIndex: 0, 'aria-label': label } : undefined)}
    >
      <table {...props} ref={ref} aria-label={label} className="ds-table" />
    </div>
  );
});

export type TableHeadProps = ComponentPropsWithoutRef<'thead'>;

/** 見出しの行を入れる */
export const TableHead = forwardRef<HTMLTableSectionElement, TableHeadProps>(
  function TableHead(props, ref) {
    return <thead {...props} ref={ref} />;
  },
);

export type TableBodyProps = ComponentPropsWithoutRef<'tbody'>;

/** 中身の行を入れる */
export const TableBody = forwardRef<HTMLTableSectionElement, TableBodyProps>(
  function TableBody(props, ref) {
    return <tbody {...props} ref={ref} />;
  },
);

export interface TableRowProps extends ComponentPropsWithoutRef<'tr'> {
  /** 選んだ行の背景にする。見た目だけなので、選択は行の中の `Checkbox` で伝える */
  selected?: boolean;
}

/** 行 */
export const TableRow = forwardRef<HTMLTableRowElement, TableRowProps>(function TableRow(
  { selected = false, className, ...props },
  ref,
) {
  return (
    <tr
      {...props}
      ref={ref}
      className={classNames(
        'ds-table-row',
        selected ? 'ds-table-row-selected' : undefined,
        className,
      )}
    />
  );
});

export interface TableHeaderCellProps extends Omit<ComponentPropsWithoutRef<'th'>, 'aria-sort'> {
  /** 何の見出しか。列なら `col`、行なら `row` */
  scope?: string;
  /** 数の列にする（右寄せ）。同じ列の `TableCell` にも付ける */
  numeric?: boolean;
  /** 今の並び順。並び替えに使っていない列には渡さない */
  sort?: 'ascending' | 'descending';
  /** 押したときに呼ぶ。渡すと見出しがボタンになる。行の並び替えはアプリが行う */
  onSort?: () => void;
}

/** 見出しのセル。行の見出しにするときは `scope="row"` を渡す */
export const TableHeaderCell = forwardRef<HTMLTableCellElement, TableHeaderCellProps>(
  function TableHeaderCell(
    { numeric = false, sort, onSort, scope = 'col', className, children, ...props },
    ref,
  ) {
    return (
      <th
        {...props}
        ref={ref}
        scope={scope}
        aria-sort={sort}
        className={classNames(
          'ds-table-header',
          numeric ? 'ds-table-numeric' : undefined,
          onSort ? 'ds-table-sortable' : undefined,
          className,
        )}
      >
        {onSort ? (
          <button type="button" className="ds-table-sort" onClick={() => onSort()}>
            {children}
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">
              {sort !== 'descending' && (
                <path d="M6.5 8L10 4.5 13.5 8" strokeWidth="1.5" strokeLinecap="round" />
              )}
              {sort !== 'ascending' && (
                <path d="M6.5 12l3.5 3.5 3.5-3.5" strokeWidth="1.5" strokeLinecap="round" />
              )}
            </svg>
          </button>
        ) : (
          children
        )}
      </th>
    );
  },
);

export interface TableCellProps extends ComponentPropsWithoutRef<'td'> {
  /** 数の列にする（右寄せで、桁の幅をそろえ、折り返さない） */
  numeric?: boolean;
}

/** 中身のセル */
export const TableCell = forwardRef<HTMLTableCellElement, TableCellProps>(function TableCell(
  { numeric = false, className, ...props },
  ref,
) {
  return (
    <td
      {...props}
      ref={ref}
      className={classNames('ds-table-cell', numeric ? 'ds-table-numeric' : undefined, className)}
    />
  );
});
