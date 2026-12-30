import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { Combobox, Dialog, DialogContent } from '../src/index.js';
import type { ComboboxProps } from '../src/index.js';

const options = [
  { value: 'yamada', label: '山田' },
  { value: 'yamamoto', label: '山本' },
  { value: 'abc', label: 'ＡＢＣ商事' },
  { value: 'sato', label: '佐藤（休職中）', disabled: true },
];
const Member = (props: Partial<ComboboxProps>) => (
  <Combobox label="担当" options={options} {...props} />
);
const input = () => screen.getByRole<HTMLInputElement>('combobox', { name: '担当' });
const list = () => screen.queryAllByRole('option').map((option) => option.textContent);
const active = () =>
  document.getElementById(input().getAttribute('aria-activedescendant')!)?.textContent;

it('押すと全部の候補が出る。打つと絞り込み、Enter で今いる候補に決まる', async () => {
  const onValueChange = vi.fn();
  render(<Member onValueChange={onValueChange} />);
  await userEvent.click(input());
  expect(list()).toHaveLength(4);
  await userEvent.keyboard('山');
  expect([list(), active()]).toEqual([['山田', '山本'], '山田']);
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(onValueChange.mock.calls).toEqual([['yamamoto']]);
  expect([input().value, list()]).toEqual(['山本', []]);
});

it('全角と半角、大文字と小文字を区別しない。マウスでも選べ、選べない候補は選べない', async () => {
  render(<Member />);
  await userEvent.type(input(), 'abc');
  await userEvent.click(screen.getByRole('option', { name: 'ＡＢＣ商事' }));
  expect(input().value).toBe('ＡＢＣ商事');
  await userEvent.click(input());
  await userEvent.click(screen.getByRole('option', { name: '佐藤（休職中）' }));
  expect(input().value).toBe('ＡＢＣ商事');
});

it('決めずに離れるか Esc で閉じると、元の選択に戻る。全部消すと選択も消える', async () => {
  const onValueChange = vi.fn();
  render(<Member defaultValue="yamada" onValueChange={onValueChange} />);
  for (const leave of ['{Tab}', '{Escape}{Escape}']) {
    await userEvent.type(input(), '本');
    await userEvent.keyboard(leave);
    expect([input().value, list()]).toEqual(['山田', []]);
  }
  expect(onValueChange).not.toHaveBeenCalled();
  await userEvent.clear(input());
  await userEvent.tab();
  expect([input().value, onValueChange.mock.calls]).toEqual(['', [[null]]]);
});

it('value を渡すと props のとおりになり、選んだ候補に印が付く', async () => {
  const { rerender } = render(<Member value="yamada" />);
  await userEvent.click(input());
  expect(screen.getByRole('option', { selected: true }).textContent).toBe('山田');
  rerender(<Member value="abc" />);
  expect(input().value).toBe('ＡＢＣ商事');
  rerender(<Member value={null} />);
  expect(input().value).toBe('');
});

it('アプリが選択を受け入れないときと、候補の文字が変わったとき、欄の文字も value に合う', async () => {
  const { rerender } = render(<Member value="yamada" />);
  await userEvent.click(input());
  await userEvent.click(screen.getByRole('option', { name: '山本' }));
  expect(input().value).toBe('山田');
  rerender(<Member value="yamada" options={[{ value: 'yamada', label: 'Yamada' }]} />);
  expect(input().value).toBe('Yamada');
});

it('打っている途中で欄や「見つかりません」を押しても、Enter でも、文字は消えない', async () => {
  render(<Member defaultValue="yamada" />);
  await userEvent.type(input(), 'x');
  await userEvent.click(input());
  await userEvent.click(screen.getByText('見つかりません', { selector: 'li' }));
  await userEvent.keyboard('{Enter}');
  expect([input().value, document.activeElement]).toEqual(['山田x', input()]);
  await userEvent.tab();
  expect(input().value).toBe('山田');
});

it('開いている間に候補が減っても、Enter で選択は消えない。空白だけでは決まらない', async () => {
  const onValueChange = vi.fn();
  const props = { name: 'member', onValueChange };
  const { rerender, container } = render(<Member {...props} defaultValue="abc" />);
  await userEvent.click(input());
  rerender(<Member {...props} options={options.slice(0, 1)} />);
  await userEvent.keyboard('{Enter}');
  expect(onValueChange).not.toHaveBeenCalled();
  // 候補に無い値は、欄にも出ず、フォームでも送らない
  expect([input().value, container.querySelector<HTMLInputElement>('[name]')!.value]).toEqual([
    '',
    '',
  ]);
  await userEvent.keyboard('　{Enter}');
  expect(onValueChange).not.toHaveBeenCalled();
});

it('開いている間に disabled になると、一覧を閉じる', async () => {
  const { rerender } = render(<Member />);
  await userEvent.type(input(), '山');
  rerender(<Member disabled />);
  expect([input().value, list()]).toEqual(['', []]);
});

it('日本語の変換中の Esc では閉じない', async () => {
  render(<Member />);
  await userEvent.type(input(), '山');
  fireEvent.keyDown(input(), { key: 'Escape', isComposing: true });
  expect([input().value, list()]).toEqual(['山', ['山田', '山本']]);
});

it('当てはまる候補が無いことを、見た目と読み上げで知らせる', async () => {
  render(<Member />);
  await userEvent.type(input(), '鈴');
  expect(list()).toEqual([]);
  expect(screen.getByRole('listbox', { name: '担当' }).textContent).toBe('見つかりません');
  await vi.waitFor(() => expect(screen.getByRole('status').textContent).toBe('見つかりません'));
});

it('名前・説明・状態が読み上げに伝わる。props と ref は input に渡り、フォームでは value を送る', () => {
  const ref = createRef<HTMLInputElement>();
  const { container } = render(
    <form>
      <Member
        {...{ ref, hint: '1 人だけ', error: '選んでください', required: true }}
        {...{ name: 'member', defaultValue: 'abc', placeholder: '例: 山田', className: 'app' }}
      />
    </form>,
  );
  expect(ref.current).toBe(input());
  expect(screen.getByRole('combobox', { description: '1 人だけ 選んでください' })).toBe(input());
  expect([input().required, input().placeholder]).toEqual([true, '例: 山田']);
  expect(input().getAttribute('aria-expanded')).toBe('false');
  expect(container.querySelector('.app')!.className).toBe('ds-field app');
  expect([...new FormData(container.querySelector('form')!)]).toEqual([['member', 'abc']]);
});

it('ダイアログの中では、Esc で一覧だけが閉じる', async () => {
  render(
    <Dialog defaultOpen>
      <DialogContent title="編集" aria-describedby={undefined}>
        <Member />
      </DialogContent>
    </Dialog>,
  );
  await userEvent.type(input(), '山');
  expect(list()).toHaveLength(2);
  await userEvent.keyboard('{Escape}');
  expect(list()).toEqual([]);
  expect(screen.getByRole('dialog', { name: '編集' })).toBeTruthy();
});

it('ダイアログの中では、覆いを押すと一覧だけが閉じて欄に戻る。次に押すとダイアログも閉じる', async () => {
  render(
    <Dialog defaultOpen>
      <DialogContent title="編集" aria-describedby={undefined}>
        <Member />
      </DialogContent>
    </Dialog>,
  );
  const overlay = document.querySelector('.ds-dialog-overlay')!;
  await userEvent.click(input());
  expect(list()).toHaveLength(4);
  await userEvent.click(overlay);
  expect(list()).toEqual([]);
  expect(screen.getByRole('dialog', { name: '編集' })).toBeTruthy();
  expect(document.activeElement).toBe(input());
  await userEvent.click(overlay);
  expect(screen.queryByRole('dialog')).toBeNull();
});
