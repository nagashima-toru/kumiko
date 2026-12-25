import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { Checkbox } from '../src/index.js';

const checkbox = (name: string) => screen.getByRole<HTMLInputElement>('checkbox', { name });

it('ラベルが読み上げの名前になり、ラベルを押しても切り替わる', async () => {
  render(<Checkbox label="お知らせを受け取る" />);
  await userEvent.click(screen.getByText('お知らせを受け取る'));
  expect(checkbox('お知らせを受け取る').checked).toBe(true);
});

it('labelHidden でも読み上げの名前が残る', () => {
  render(<Checkbox label="会議の資料を選ぶ" labelHidden />);
  expect(checkbox('会議の資料を選ぶ')).toBeTruthy();
});

it('indeterminate は「一部だけ」と伝わり、押したあとも props のとおりになる', async () => {
  const onChange = vi.fn();
  const props = { label: 'すべて選ぶ', checked: false, onChange };
  const { rerender } = render(<Checkbox {...props} indeterminate />);
  const input = checkbox('すべて選ぶ');
  expect(input.matches(':indeterminate')).toBe(true);
  await userEvent.click(input);
  expect(onChange).toHaveBeenCalledOnce();
  expect(input.indeterminate).toBe(true);
  rerender(<Checkbox {...props} checked />);
  expect([input.checked, input.indeterminate]).toEqual([true, false]);
});

it('disabled のとき切り替わらない', async () => {
  render(<Checkbox label="同意する" disabled />);
  await userEvent.click(screen.getByText('同意する'));
  expect(checkbox('同意する').checked).toBe(false);
});

it('ref と残りの props は input に、className は一番外に渡る', () => {
  const ref = createRef<HTMLInputElement>();
  const { container } = render(
    <Checkbox ref={ref} label="同意する" name="agree" className="app" />,
  );
  expect(ref.current).toBe(checkbox('同意する'));
  expect(ref.current!.name).toBe('agree');
  expect(container.firstElementChild!.className).toBe('ds-checkbox app');
});

it('type を渡すと型のエラーになる', () => {
  // @ts-expect-error チェックボックスだけにする（pnpm typecheck が確かめる）
  expect(<Checkbox label="同意する" type="radio" />).toBeTruthy();
});
