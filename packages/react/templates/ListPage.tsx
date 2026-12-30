'use client';

// 一覧の画面。見出しの操作・ツールバー・絞り込み・一括操作・行ごとの操作・読み込み中と空とエラーが入っている。
// 使い方: アプリに写し、Doc の項目・文言・渡す関数を、アプリのものに替える。使わない部分は消す
import {
  Button,
  Checkbox,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TextField,
} from '@kumiko-ds/react';
import type { TableHeaderCellProps } from '@kumiko-ds/react';
import { useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';

export interface Doc {
  id: string;
  name: string;
  owner: string;
  pages: number;
  updatedOn: string;
}

export interface ListPageProps {
  status: 'loading' | 'error' | 'ready';
  /** 絞り込む前のすべて。読み直している間は、前の結果を渡したままにする */
  docs: Doc[];
  /** 一覧を取った時刻 */
  updatedAt?: string;
  onReload: () => void;
  onCreate: () => void;
  onEdit: (id: string) => void;
  /** 消し終えたら docs から除く。失敗したら throw する */
  onDelete: (ids: string[]) => Promise<void>;
}

/**
 * 横に送っても見えるよう、右端に固定するセル。狭い幅では、下に続きがあると分かるよう左に線を引く
 * （表の罫線はセルと一緒に動かないので、before で描く）
 */
const fixedCell =
  'sticky right-0 before:absolute before:inset-y-0 before:left-0 before:border-l before:border-border-strong sm:before:hidden';

type SortKey = 'name' | 'pages';

export function ListPage(props: ListPageProps) {
  const { status, docs, updatedAt, onReload, onCreate, onEdit, onDelete } = props;
  const [keyword, setKeyword] = useState('');
  const [owner, setOwner] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; order: 'ascending' | 'descending' }>({
    key: 'name',
    order: 'ascending',
  });
  const [checked, setChecked] = useState<string[]>([]);
  const filterId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);

  const filters = [keyword, owner].filter(Boolean).length;
  const shown = docs
    .filter((doc) => doc.name.includes(keyword) && (!owner || doc.owner === owner))
    .sort((a, b) => {
      const order = sort.key === 'name' ? a.name.localeCompare(b.name, 'ja') : a.pages - b.pages;
      return sort.order === 'ascending' ? order : -order;
    });
  const selected = shown.filter((doc) => checked.includes(doc.id)).map((doc) => doc.id);
  // エラーの間は表が出ないので、選んだままでも一括操作の帯は出さない
  const selecting = status !== 'error' && selected.length > 0;
  const all = selecting && selected.length === shown.length;

  const select = (ids: string[]) => {
    setChecked(ids);
    // 選んだまま条件を変えると、選んだ行が見えなくなる
    if (ids.length > 0) setFilterOpen(false);
  };
  const clearFilters = () => {
    setKeyword('');
    setOwner('');
  };
  // 一括操作の帯が消えるとき、フォーカスを失わせない。表も消えていたら、ページの見出しに移す
  const focusList = () => (selectAllRef.current ?? headingRef.current)?.focus();

  const sortable = (key: SortKey): TableHeaderCellProps => ({
    sort: sort.key === key ? sort.order : undefined,
    onSort: () =>
      setSort((now) => ({
        key,
        order: now.key === key && now.order === 'ascending' ? 'descending' : 'ascending',
      })),
  });

  const count = selecting
    ? `${selected.length} 件を選択中 / ${docs.length} 件`
    : filters > 0
      ? `${shown.length} / ${docs.length} 件`
      : `${docs.length} 件`;

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-stack-md p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold text-text-primary">
            書類
          </h1>
          <p className="text-sm text-text-secondary">チームで使う書類の一覧です。</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={onCreate}>
            書類を追加
          </Button>
        </div>
      </div>

      <section
        aria-label="書類の一覧"
        className="rounded-lg border border-border-default bg-surface-default shadow-sm"
      >
        <div
          className={`flex flex-wrap items-center gap-x-2 gap-y-stack-sm rounded-t-lg border-b border-border-default p-inset-sm text-sm sm:p-inset-md ${
            selecting
              ? 'sticky top-0 z-sticky bg-surface-subtle text-text-strong sm:static'
              : 'text-text-secondary'
          }`}
        >
          {/* 読み上げに伝わるよう、この要素は入れ替えず、文だけを替える */}
          <p aria-live="polite">{docs.length > 0 || status === 'ready' ? count : ''}</p>
          {selecting ? (
            <>
              <Button
                onClick={() => {
                  select([]);
                  focusList();
                }}
              >
                選択を解除
              </Button>
              <DeleteButton
                count={selected.length}
                onDelete={async () => {
                  await onDelete(selected);
                  select([]);
                }}
                onDeleted={focusList}
              />
            </>
          ) : (
            <>
              <Button
                ref={filterButtonRef}
                aria-expanded={filterOpen}
                aria-controls={filterId}
                onClick={() => setFilterOpen((open) => !open)}
              >
                {filters > 0 ? `絞り込み（${filters}）` : '絞り込み'}
              </Button>
              <div className="ml-auto flex items-center gap-2">
                {updatedAt && <p className="text-xs text-text-muted">{updatedAt} 更新</p>}
                <Button onClick={onReload}>再読み込み</Button>
              </div>
            </>
          )}
        </div>

        <div
          id={filterId}
          hidden={!filterOpen}
          className="border-b border-border-default bg-surface-subtle p-inset-md"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <TextField
              label="名前"
              type="search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
            <Select label="担当" value={owner} onChange={(event) => setOwner(event.target.value)}>
              <option value="">すべて</option>
              {/* 選んでいる担当は、書類が無くなっても残す（消すと、表示と条件がずれる） */}
              {[...new Set([...docs.map((doc) => doc.owner), owner])]
                .filter(Boolean)
                .map((name) => (
                  <option key={name}>{name}</option>
                ))}
            </Select>
            <Button onClick={clearFilters}>条件を消す</Button>
          </div>
        </div>

        <div aria-busy={status === 'loading'}>
          {status === 'error' ? (
            <Message
              alert
              text="書類を読み込めませんでした。"
              action={
                <Button
                  onClick={() => {
                    // 押したボタンは読み込み中に消えるので、フォーカスを残る要素に移す
                    headingRef.current?.focus();
                    onReload();
                  }}
                >
                  やり直す
                </Button>
              }
            />
          ) : status === 'loading' && docs.length === 0 ? (
            <Message text="読み込んでいます…" />
          ) : docs.length === 0 ? (
            <Message
              text="書類はまだありません。"
              action={<Button onClick={onCreate}>書類を追加</Button>}
            />
          ) : shown.length === 0 ? (
            <Message
              text="条件に合う書類はありません。"
              action={
                <Button
                  onClick={() => {
                    clearFilters();
                    filterButtonRef.current?.focus();
                  }}
                >
                  条件を消す
                </Button>
              }
            />
          ) : (
            <Table label="書類">
              <TableHead>
                <TableRow>
                  <TableHeaderCell className="w-px">
                    <Checkbox
                      ref={selectAllRef}
                      label="すべて選ぶ"
                      labelHidden
                      checked={all}
                      indeterminate={selecting && !all}
                      onChange={() => select(all ? [] : shown.map((doc) => doc.id))}
                    />
                  </TableHeaderCell>
                  <TableHeaderCell {...sortable('name')}>名前</TableHeaderCell>
                  <TableHeaderCell>担当</TableHeaderCell>
                  <TableHeaderCell numeric {...sortable('pages')}>
                    枚数
                  </TableHeaderCell>
                  <TableHeaderCell>更新日</TableHeaderCell>
                  <TableHeaderCell className={`${fixedCell} w-px bg-surface-default`}>
                    操作
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shown.map((doc) => {
                  const on = selected.includes(doc.id);
                  return (
                    <TableRow key={doc.id} selected={on}>
                      <TableCell>
                        <Checkbox
                          label={`${doc.name}を選ぶ`}
                          labelHidden
                          checked={on}
                          onChange={() =>
                            select(
                              on ? selected.filter((id) => id !== doc.id) : [...selected, doc.id],
                            )
                          }
                        />
                      </TableCell>
                      <TableHeaderCell scope="row" className="min-w-40">
                        {doc.name}
                      </TableHeaderCell>
                      <TableCell className="whitespace-nowrap">{doc.owner}</TableCell>
                      <TableCell numeric>{doc.pages.toLocaleString('ja')}</TableCell>
                      <TableCell className="whitespace-nowrap">{doc.updatedOn}</TableCell>
                      {/* 下が透けないよう、行と同じ背景を付ける */}
                      <TableCell
                        className={`${fixedCell} ${on ? 'bg-action-selected-bg' : 'bg-surface-default'}`}
                      >
                        <Button
                          size="sm"
                          aria-label={`${doc.name}を編集`}
                          onClick={() => onEdit(doc.id)}
                        >
                          編集
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </section>
    </main>
  );
}

/** 一覧の中身の位置に出す、読み込み中・空・エラーの文 */
function Message({ text, action, alert }: { text: string; action?: ReactNode; alert?: boolean }) {
  return (
    <div className="grid justify-items-center gap-stack-md p-inset-lg text-center text-sm">
      {alert ? (
        <p role="alert" className="flex items-center gap-1 text-status-danger-text">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden className="size-5">
            <path
              d="M10 6v5m0 3v.01M2 10a8 8 0 1 1 0 .01"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          {text}
        </p>
      ) : (
        <p className="text-text-secondary">{text}</p>
      )}
      {action}
    </div>
  );
}

/** 危険な操作は、確かめてから行う */
function DeleteButton({
  count,
  onDelete,
  onDeleted,
}: {
  count: number;
  onDelete: () => Promise<void>;
  /** 消したあと、ダイアログを閉じてフォーカスを移すときに呼ぶ */
  onDeleted: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'idle' | 'deleting' | 'failed'>('idle');
  const deletedRef = useRef(false);

  const run = async () => {
    if (state === 'deleting') return;
    setState('deleting');
    try {
      deletedRef.current = true;
      await onDelete();
      setOpen(false);
    } catch {
      deletedRef.current = false;
      setState('failed');
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (state === 'deleting') return;
        setState('idle');
        setOpen(next);
      }}
    >
      <Button variant="danger" onClick={() => setOpen(true)}>
        削除
      </Button>
      <DialogContent
        title={`${count} 件の書類を削除しますか？`}
        size="sm"
        onCloseAutoFocus={(event) => {
          if (!deletedRef.current) return;
          event.preventDefault();
          onDeleted();
        }}
      >
        <DialogBody>
          <p className="text-sm text-text-secondary">削除した書類は元に戻せません。</p>
          {state === 'failed' && (
            <p role="alert" className="text-sm text-status-danger-text">
              エラー: 削除できませんでした。もう一度試してください。
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">キャンセル</Button>
          </DialogClose>
          <Button variant="danger" onClick={run}>
            {state === 'deleting' ? '削除しています…' : '削除する'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
