import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import { FormPage } from '../templates/FormPage.js';
import { ListPage } from '../templates/ListPage.js';
import type { ListPageProps } from '../templates/ListPage.js';

const docs = [
  { id: 'a', name: '会議の資料', owner: '山田', pages: 12, updatedOn: '2026/12/01' },
  { id: 'b', name: '見積もり', owner: '佐藤', pages: 3, updatedOn: '2026/12/02' },
];
const button = (name: string) => screen.getByRole('button', { name });
const checkbox = (name: string) => screen.getByRole<HTMLInputElement>('checkbox', { name });

function List(props: Partial<ListPageProps>) {
  const [rows, setRows] = useState(props.docs ?? docs);
  return (
    <ListPage
      status="ready"
      onReload={() => {}}
      onCreate={() => {}}
      onEdit={() => {}}
      onDelete={async (ids) => setRows((now) => now.filter((doc) => !ids.includes(doc.id)))}
      {...props}
      docs={rows}
    />
  );
}

it('一覧: 絞り込むと件数が変わり、合うものが無ければ条件を消せる', async () => {
  render(<List />);
  await userEvent.click(button('絞り込み'));
  await userEvent.type(screen.getByRole('searchbox', { name: '名前' }), '見積');
  expect(screen.getByText('1 / 2 件')).toBeTruthy();
  await userEvent.type(screen.getByRole('searchbox', { name: '名前' }), 'なし');
  expect(screen.getByText('条件に合う書類はありません。')).toBeTruthy();
  await userEvent.click(screen.getAllByRole('button', { name: '条件を消す' })[1]!);
  expect(screen.getByText('2 件')).toBeTruthy();
  expect(document.activeElement).toBe(button('絞り込み'));
});

it('一覧: 選ぶとツールバーが一括操作に替わり、解除するとフォーカスが「すべて選ぶ」に移る', async () => {
  render(<List />);
  await userEvent.click(checkbox('見積もりを選ぶ'));
  expect(screen.getByText('1 件を選択中 / 2 件')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '絞り込み' })).toBeNull();
  await userEvent.click(button('選択を解除'));
  expect(document.activeElement).toBe(checkbox('すべて選ぶ'));
});

it.each([
  ['1 件', '見積もりを選ぶ', () => checkbox('すべて選ぶ')],
  ['すべて', 'すべて選ぶ', () => screen.getByRole('heading', { name: '書類' })],
])('一覧: %sを確かめてから消すと、フォーカスが残る', async (_name, target, focused) => {
  render(<List />);
  await userEvent.click(checkbox(target));
  await userEvent.click(button('削除'));
  await userEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: '削除する' }),
  );
  await waitFor(() => expect(document.activeElement).toBe(focused()));
  expect(screen.queryByText('見積もり')).toBeNull();
});

it('一覧: 消せなかったときは、ダイアログの中で伝え、選択を残す', async () => {
  render(<List onDelete={() => Promise.reject(new Error())} />);
  await userEvent.click(checkbox('見積もりを選ぶ'));
  await userEvent.click(button('削除'));
  await userEvent.click(button('削除する'));
  expect((await screen.findByRole('alert')).textContent).toContain('削除できませんでした');
  await userEvent.click(button('キャンセル'));
  expect(checkbox('見積もりを選ぶ').checked).toBe(true);
});

it.each([
  ['loading', '読み込んでいます…'],
  ['ready', '書類はまだありません。'],
  ['error', '書類を読み込めませんでした。'],
] as const)('一覧: 中身が無いときの %s でも、見出しとツールバーを残す', (status, text) => {
  render(<List status={status} docs={[]} />);
  expect(screen.getByText(text)).toBeTruthy();
  expect(button('絞り込み')).toBeTruthy();
});

it('一覧: やり直すと、押したボタンが消えてもフォーカスが残る', async () => {
  const onReload = vi.fn();
  render(<List status="error" docs={[]} onReload={onReload} />);
  await userEvent.click(button('やり直す'));
  expect(onReload).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: '書類' }));
});

it('一覧: 選んだままエラーになると一括操作の帯を消し、読み直せたら選択を戻す', async () => {
  const { rerender } = render(<List />);
  await userEvent.click(checkbox('見積もりを選ぶ'));
  rerender(<List status="error" />);
  expect(screen.queryByRole('button', { name: '削除' })).toBeNull();
  expect(screen.queryByText(/選択中/)).toBeNull();
  expect(button('絞り込み')).toBeTruthy();
  rerender(<List />);
  expect(checkbox('見積もりを選ぶ').checked).toBe(true);
  expect(button('削除')).toBeTruthy();
});

it('一覧: 絞り込んだ担当の書類がすべて無くなっても、担当の表示と条件がそろう', async () => {
  render(<List />);
  await userEvent.click(button('絞り込み'));
  await userEvent.selectOptions(screen.getByRole('combobox', { name: '担当' }), '佐藤');
  await userEvent.click(checkbox('見積もりを選ぶ'));
  await userEvent.click(button('削除'));
  await userEvent.click(button('削除する'));
  await userEvent.click(await screen.findByRole('button', { name: '絞り込み（1）' }));
  const owner = screen.getByRole<HTMLSelectElement>('combobox', { name: '担当' });
  expect(owner.value).toBe('佐藤');
  expect(screen.getByText('0 / 1 件')).toBeTruthy();
  await userEvent.selectOptions(owner, 'すべて');
  expect(screen.getByRole('rowheader', { name: '会議の資料' })).toBeTruthy();
});

it('フォーム: 間違いがあると、最初の間違いの欄に移り、直すと文が消える', async () => {
  const onSave = vi.fn();
  render(<FormPage owners={['山田']} onSave={onSave} onCancel={() => {}} />);
  await userEvent.click(button('追加する'));
  const name = screen.getByRole('textbox', { name: '名前' });
  expect(document.activeElement).toBe(name);
  await userEvent.type(name, '議事録');
  expect(screen.queryByText('名前を入れてください')).toBeNull();
  await userEvent.click(button('追加する'));
  expect(document.activeElement).toBe(screen.getByRole('combobox', { name: '担当' }));
  expect(onSave).not.toHaveBeenCalled();
});

async function fill() {
  await userEvent.type(screen.getByRole('textbox', { name: '名前' }), '議事録');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: '担当' }), '山田');
  await userEvent.type(screen.getByRole('textbox', { name: '期限' }), '2026-12-31{Tab}');
}

it('フォーム: 送り直すと、間違いがあって保存しないときも、前の失敗の文が消える', async () => {
  const onSave = vi.fn().mockRejectedValue(new Error());
  render(<FormPage owners={['山田']} onSave={onSave} onCancel={() => {}} />);
  await fill();
  await userEvent.click(button('追加する'));
  await screen.findByRole('alert');
  await userEvent.clear(screen.getByRole('textbox', { name: '名前' }));
  await userEvent.click(button('追加する'));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(onSave).toHaveBeenCalledOnce();
});

it('フォーム: 保存中は欄を変えられず、フォーカスが残り、失敗したらまた変えられる', async () => {
  let fail = () => {};
  const onSave = vi.fn(() => new Promise<void>((_, reject) => (fail = () => reject(new Error()))));
  render(<FormPage owners={['山田']} onSave={onSave} onCancel={() => {}} />);
  await fill();
  const name = screen.getByRole<HTMLInputElement>('textbox', { name: '名前' });
  // 欄の中で Enter を押して送る
  await userEvent.type(name, '{Enter}');
  expect(document.activeElement).toBe(button('保存しています…'));
  await userEvent.type(name, '（改）');
  expect(name.value).toBe('議事録');
  fail();
  await screen.findByRole('alert');
  await userEvent.type(name, '（改）');
  expect(name.value).toBe('議事録（改）');
});

it('フォーム: 入れた値を渡して保存し、失敗したら伝えて、入れた内容を残す', async () => {
  const onSave = vi.fn().mockRejectedValue(new Error());
  render(<FormPage owners={['山田']} onSave={onSave} onCancel={() => {}} />);
  await fill();
  await userEvent.click(button('追加する'));
  expect((await screen.findByRole('alert')).textContent).toContain('保存できませんでした');
  expect(onSave).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ name: '議事録', owner: '山田', dueOn: '2026-12-31', scope: 'team' }),
  );
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: '名前' }).value).toBe('議事録');
});
