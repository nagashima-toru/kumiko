import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { Switch } from '../src/index.js';

const getSwitch = (name: string, checked: boolean) =>
  screen.getByRole<HTMLInputElement>('switch', { name, checked });

it('スイッチとして読み上げ、ラベルを押しても Space でも切り替わる', async () => {
  render(<Switch label="通知を受け取る" />);
  getSwitch('通知を受け取る', false);
  await userEvent.click(screen.getByText('通知を受け取る'));
  expect(getSwitch('通知を受け取る', true)).toBe(document.activeElement);
  await userEvent.keyboard(' ');
  getSwitch('通知を受け取る', false);
});

it('checked を渡すと、押しても props のとおりのまま。labelHidden でも名前が残る', async () => {
  const onChange = vi.fn();
  render(<Switch label="通知を受け取る" labelHidden checked={false} onChange={onChange} />);
  await userEvent.click(getSwitch('通知を受け取る', false));
  expect(onChange).toHaveBeenCalledOnce();
  getSwitch('通知を受け取る', false);
});

it('disabled のとき切り替わらない', async () => {
  render(<Switch label="通知を受け取る" defaultChecked disabled />);
  await userEvent.click(screen.getByText('通知を受け取る'));
  getSwitch('通知を受け取る', true);
});

it('ref と残りの props は input に、className は一番外に渡る', () => {
  const ref = createRef<HTMLInputElement>();
  const { container } = render(<Switch ref={ref} label="通知" name="notify" className="app" />);
  expect(ref.current).toBe(getSwitch('通知', false));
  expect(ref.current!.name).toBe('notify');
  expect(container.firstElementChild!.className).toBe('ds-choice app');
});

it('type や role を渡すと型のエラーになる', () => {
  // @ts-expect-error スイッチだけにする（pnpm typecheck が確かめる）
  expect(<Switch label="通知" type="radio" />).toBeTruthy();
  // @ts-expect-error スイッチだけにする（pnpm typecheck が確かめる）
  expect(<Switch label="通知" role="checkbox" />).toBeTruthy();
});
