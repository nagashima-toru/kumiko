import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { DateField } from '../src/index.js';

it('打った日付と、カレンダーで選んだ日付に決まる', async () => {
  const onValueChange = vi.fn();
  render(<DateField label="開始日" onValueChange={onValueChange} />);
  await userEvent.type(screen.getByRole('textbox', { name: '開始日' }), '20260102{Enter}');
  await userEvent.click(screen.getByRole('button', { name: '開始日のカレンダーを開く' }));
  await userEvent.keyboard('{ArrowRight}{Enter}');
  expect(onValueChange.mock.calls).toEqual([['2026-01-02'], ['2026-01-03']]);
});
