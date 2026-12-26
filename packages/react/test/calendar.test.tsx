import { expect, it } from 'vitest';
import { addDays, addMonths, weeksOfMonth } from '../src/dates.js';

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
