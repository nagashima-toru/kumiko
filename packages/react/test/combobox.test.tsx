import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Combobox } from '../src/index.js';

const options = ['山田', '山本', '佐藤'].map((label, i) => ({ value: String(i), label }));

it('打つと絞り込み、Enter で今いる候補に決まる', async () => {
  const onValueChange = vi.fn();
  render(<Combobox label="担当" options={options} onValueChange={onValueChange} />);
  await userEvent.type(screen.getByRole('combobox', { name: '担当' }), '山');
  expect(screen.getAllByRole('option')).toHaveLength(2);
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(onValueChange.mock.calls).toEqual([['1']]);
});
