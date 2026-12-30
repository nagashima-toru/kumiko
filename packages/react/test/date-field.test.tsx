import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { DateField, Dialog, DialogContent } from '../src/index.js';

const input = () => screen.getByRole<HTMLInputElement>('textbox', { name: '開始日' });
const opener = () => screen.getByRole('button', { name: '開始日のカレンダーを開く' });
const popup = () => screen.queryByRole('dialog', { name: '開始日のカレンダー' });

it('打った日付が、離れたときに決まり、同じ形で出る。消すと null になる', async () => {
  const onValueChange = vi.fn();
  render(<DateField label="開始日" onValueChange={onValueChange} />);
  await userEvent.type(input(), '20260102');
  expect(onValueChange).not.toHaveBeenCalled();
  await userEvent.tab();
  expect(input().value).toBe('2026/01/02');
  await userEvent.clear(input());
  await userEvent.tab();
  expect([input().value, onValueChange.mock.calls]).toEqual(['', [['2026-01-02'], [null]]]);
});

it('誤った日付は、文字を残してエラーを出し、値を null にする。直すと消える', async () => {
  const onValueChange = vi.fn();
  const range = { min: '2026-04-01', max: '2027-03-31' };
  render(
    <DateField label="開始日" defaultValue="2026-05-01" {...range} onValueChange={onValueChange} />,
  );
  await userEvent.clear(input());
  await userEvent.type(input(), '2026/2/30{Enter}');
  const form = '日付を 2026/12/26 の形で入れてください';
  expect(screen.getByRole('textbox', { description: form })).toBe(input());
  expect([input().value, input().validationMessage]).toEqual(['2026/2/30', form]);
  expect(onValueChange.mock.calls).toEqual([[null]]);
  await userEvent.clear(input());
  await userEvent.type(input(), '2026/3/31');
  await userEvent.tab();
  screen.getByText('2026/04/01 から 2027/03/31 までの日付を入れてください');
  await userEvent.clear(input());
  await userEvent.type(input(), '2026/4/1{Enter}');
  expect([input().value, input().validationMessage]).toEqual(['2026/04/01', '']);
  expect(input().hasAttribute('aria-invalid')).toBe(false);
});

it('誤った日付が残っている間と、それを直している間は、アプリの error を出さない', async () => {
  render(<DateField label="開始日" error="日付を入れてください" />);
  await userEvent.type(input(), '2026/2/30{Enter}');
  expect(screen.queryByText('日付を入れてください')).toBeNull();
  screen.getByText('日付を 2026/12/26 の形で入れてください');
  await userEvent.type(input(), '{Backspace}');
  expect(input().hasAttribute('aria-invalid')).toBe(false);
  await userEvent.clear(input());
  screen.getByText('日付を入れてください');
});

it('カレンダーは今の日付から始まり、選ぶと閉じてボタンに戻る', async () => {
  render(<DateField label="開始日" defaultValue="2026-12-26" />);
  await userEvent.click(opener());
  expect(document.activeElement!.getAttribute('aria-label')).toBe('2026年12月26日 土曜日');
  await userEvent.keyboard('{ArrowRight}{Enter}');
  expect([input().value, popup(), document.activeElement]).toEqual(['2026/12/27', null, opener()]);
});

it('value を渡すと props のとおりになる。誤った文字のあとにアプリが入れた日付も出る', async () => {
  const { rerender } = render(<DateField label="開始日" value={null} />);
  await userEvent.type(input(), 'abc');
  await userEvent.tab();
  expect(input().value).toBe('abc');
  rerender(<DateField label="開始日" value="2026-01-02" />);
  expect([input().value, input().validationMessage]).toEqual(['2026/01/02', '']);
  rerender(<DateField label="開始日" value={null} />);
  expect(input().value).toBe('');
});

it('min が変わって正しい日付になると決まる。アプリが null を受け入れなくても、文字とエラーは残る', async () => {
  const onValueChange = vi.fn();
  const props = { label: '開始日', onValueChange };
  const { rerender } = render(<DateField {...props} value="2026-05-01" min="2026-05-01" />);
  await userEvent.clear(input());
  await userEvent.type(input(), '2026/4/20{Enter}');
  const message = '2026/05/01 以降の日付を入れてください';
  expect([input().value, input().validationMessage]).toEqual(['2026/4/20', message]);
  rerender(<DateField {...props} value={null} min="2026-04-01" />);
  expect(onValueChange.mock.calls).toEqual([[null], ['2026-04-20']]);
  expect(input().validationMessage).toBe('');
});

it('min と一緒にアプリが日付を入れたら、残した文字よりそちらを使う', async () => {
  const onValueChange = vi.fn();
  const props = { label: '開始日', onValueChange };
  const { rerender } = render(<DateField {...props} value={null} min="2026-05-01" />);
  await userEvent.type(input(), '2026/4/20{Enter}');
  rerender(<DateField {...props} value="2026-06-01" min="2026-04-01" />);
  expect([input().value, onValueChange.mock.calls]).toEqual(['2026/06/01', []]);
});

it('開いている間に disabled になると閉じ、戻しても開き直さない', async () => {
  const { rerender } = render(<DateField label="開始日" />);
  await userEvent.click(opener());
  rerender(<DateField label="開始日" disabled />);
  rerender(<DateField label="開始日" />);
  expect(popup()).toBeNull();
});

it('props と ref は input に渡り、フォームでは 2026-12-26 の形で送る。disabled では開けない', async () => {
  const ref = createRef<HTMLInputElement>();
  const field = { ref, label: '開始日', name: 'start', defaultValue: '2026-12-26' };
  const { container, rerender } = render(<form children={<DateField {...field} required />} />);
  expect([ref.current, input().required]).toEqual([input(), true]);
  expect([...new FormData(container.querySelector('form')!)]).toEqual([['start', '2026-12-26']]);
  rerender(<form children={<DateField {...field} disabled />} />);
  await userEvent.click(opener());
  expect(popup()).toBeNull();
});

it('ダイアログの中では、Esc でカレンダーだけが閉じる', async () => {
  render(
    <Dialog defaultOpen>
      <DialogContent title="編集" aria-describedby={undefined}>
        <DateField label="開始日" />
      </DialogContent>
    </Dialog>,
  );
  await userEvent.click(opener());
  expect(popup()).toBeTruthy();
  await userEvent.keyboard('{Escape}');
  expect(popup()).toBeNull();
  expect(screen.getByRole('dialog', { name: '編集' })).toBeTruthy();
});

it('ダイアログの中では、覆いを押すとカレンダーだけが閉じてボタンに戻る。次に押すとダイアログも閉じる', async () => {
  render(
    <Dialog defaultOpen>
      <DialogContent title="編集" aria-describedby={undefined}>
        <DateField label="開始日" />
      </DialogContent>
    </Dialog>,
  );
  const overlay = document.querySelector('.ds-dialog-overlay')!;
  await userEvent.click(opener());
  expect(popup()).toBeTruthy();
  await userEvent.click(overlay);
  expect(popup()).toBeNull();
  expect(screen.getByRole('dialog', { name: '編集' })).toBeTruthy();
  expect(document.activeElement).toBe(opener());
  await userEvent.click(overlay);
  expect(screen.queryByRole('dialog', { name: '編集' })).toBeNull();
});
