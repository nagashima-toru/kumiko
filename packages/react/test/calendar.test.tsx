import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Calendar } from '../src/Calendar.js';
import type { CalendarProps } from '../src/Calendar.js';
import { addDays, addMonths, parseDate, weeksOfMonth } from '../src/dates.js';

const show = (props: Partial<CalendarProps> = {}) => {
  const onSelect = vi.fn();
  render(<Calendar value="2026-12-26" weekStartsOn={0} onSelect={onSelect} {...props} />);
  screen.getByRole('button', { name: '2026年12月26日 土曜日' }).focus();
  return onSelect;
};
const focused = () => document.activeElement!.getAttribute('aria-label');

it('日付の計算: 月の終わり・うるう年・年の端', () => {
  expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
  expect(addMonths('2028-03-31', -1)).toBe('2028-02-29');
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect([addDays('9999-12-31', 1), addMonths('0001-01-01', -1)]).toEqual([
    '9999-12-31',
    '0001-01-01',
  ]);
  expect(weeksOfMonth('2026-12-26', 0)[0]!.indexOf('2026-12-01')).toBe(2);
  expect(weeksOfMonth('2026-12-26', 1)[0]!.indexOf('2026-12-01')).toBe(1);
});

it.each([
  ['2026/1/2', '2026-01-02'],
  ['2026-01-02', '2026-01-02'],
  ['20260102', '2026-01-02'],
  ['２０２６／１／２', '2026-01-02'],
  ['2026/2/30', null],
  ['2026/13/1', null],
  ['2026/1-2', null],
  ['26/1/2', null],
])('打った文字を日付にする: %s', (text, iso) => {
  expect(parseDate(text)).toBe(iso);
});

it.each([
  ['{ArrowLeft}', '2026年12月25日 金曜日'],
  ['{ArrowDown}', '2027年1月2日 土曜日'],
  ['{ArrowUp}', '2026年12月19日 土曜日'],
  ['{PageUp}', '2026年11月26日 木曜日'],
  ['{Home}', '2026年12月20日 日曜日'],
  ['{End}{ArrowRight}', '2026年12月27日 日曜日'],
])('キー %s で日を移る', async (keys, name) => {
  show();
  await userEvent.keyboard(keys);
  expect(focused()).toBe(name);
});

it('選んだ日と今日が伝わる。Enter と押したときに、その日を渡す', async () => {
  vi.setSystemTime(new Date(2026, 11, 24));
  const onSelect = show();
  expect(screen.getByRole('gridcell', { selected: true }).textContent).toBe('26');
  expect(screen.getByText('24').getAttribute('aria-current')).toBe('date');
  fireEvent.click(screen.getByText('5'));
  vi.useRealTimers();
  await userEvent.keyboard('{Enter}');
  expect(onSelect.mock.calls).toEqual([['2026-12-05'], ['2026-12-26']]);
});

it('min と max の外には移れず、選べない', async () => {
  const onSelect = show({ min: '2026-12-20', max: '2027-01-05' });
  await userEvent.click(screen.getByText('19'));
  await userEvent.click(screen.getByRole('button', { name: '前の月' }));
  expect(onSelect).not.toHaveBeenCalled();
  screen.getByRole('grid', { name: '2026年12月' });
  await userEvent.click(screen.getByRole('button', { name: '次の月' }));
  expect(screen.getByText('5').tabIndex).toBe(0);
  expect(screen.getByText<HTMLButtonElement>('6').disabled).toBe(true);
});

it('開いている間に範囲が変わっても、Tab で入れる日が残る', () => {
  const props = { value: '2026-12-10', weekStartsOn: 0, onSelect: vi.fn() } as const;
  const { rerender } = render(<Calendar {...props} />);
  rerender(<Calendar {...props} min="2026-12-20" />);
  expect(screen.getByText('20').tabIndex).toBe(0);
});
