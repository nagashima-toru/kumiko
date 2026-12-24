// 部品のテストの環境（jsdom・Testing Library）が動くことの仮のテスト。最初の部品のテストで置き換える
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { expect, it } from 'vitest';

function Sample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>開く</button>
      {open && createPortal(<p>中身</p>, document.body)}
    </>
  );
}

it('部品を描き、押すと body の直下に中身が出る', async () => {
  render(<Sample />);
  expect(screen.queryByText('中身')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: '開く' }));
  expect(screen.getByText('中身').parentElement).toBe(document.body);
});

it('前のテストで描いたものが残らない', () => {
  expect(document.body.textContent).toBe('');
});
