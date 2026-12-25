import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { Button } from '../src/index.js';

it('type を渡さないと button になり、form を送信しない。submit を渡すと送信する', async () => {
  const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
  render(
    <form onSubmit={onSubmit}>
      <Button>開く</Button>
      <Button asChild>
        <button>選ぶ</button>
      </Button>
      <Button type="submit">保存</Button>
    </form>,
  );
  await userEvent.click(screen.getByRole('button', { name: '開く' }));
  await userEvent.click(screen.getByRole('button', { name: '選ぶ' }));
  expect(onSubmit).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: '保存' }));
  expect(onSubmit).toHaveBeenCalledOnce();
});

it('disabled のとき onClick が呼ばれない', async () => {
  const onClick = vi.fn();
  const { rerender } = render(<Button onClick={onClick}>保存</Button>);
  await userEvent.click(screen.getByRole('button'));
  expect(onClick).toHaveBeenCalledOnce();
  rerender(
    <Button onClick={onClick} disabled>
      保存
    </Button>,
  );
  await userEvent.click(screen.getByRole('button'));
  expect(onClick).toHaveBeenCalledOnce();
});

it('asChild でリンクに付けると、リンクのまま見た目のクラスが付く', () => {
  render(
    <Button asChild variant="primary">
      <a href="/list" className="app">
        一覧を開く
      </a>
    </Button>,
  );
  const link = screen.getByRole('link', { name: '一覧を開く' });
  expect(link.getAttribute('href')).toBe('/list');
  expect(link.className).toBe('ds-button ds-button-primary ds-button-md app');
  expect(link.hasAttribute('type')).toBe(false);
  expect(screen.queryByRole('button')).toBeNull();
});

it('ref・className と残りの props が渡る。既定は secondary と md', () => {
  const ref = createRef<HTMLButtonElement>();
  render(
    <Button ref={ref} className="app" aria-describedby="note">
      保存
    </Button>,
  );
  const button = screen.getByRole('button');
  expect(ref.current).toBe(button);
  expect(button.className).toBe('ds-button ds-button-secondary ds-button-md app');
  expect(button.getAttribute('aria-describedby')).toBe('note');
});
