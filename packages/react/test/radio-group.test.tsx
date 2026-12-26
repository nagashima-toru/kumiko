import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { Radio, RadioGroup } from '../src/index.js';
import type { RadioGroupProps } from '../src/index.js';

const Frequency = (props: Partial<RadioGroupProps>) => (
  <RadioGroup label="頻度" {...props}>
    <Radio value="now" label="すぐに" />
    <Radio value="daily" label="1 日 1 回" />
    <Radio value="never" label="受け取らない" disabled />
  </RadioGroup>
);
const checked = () =>
  screen.getAllByRole<HTMLInputElement>('radio').flatMap((r) => (r.checked ? r.value : []));

it('ラベルがまとまりの名前に、補足とエラーが説明になる。必須とエラーも伝わる', () => {
  render(<Frequency hint="あとで変えられます" error="選んでください" required />);
  const description = 'あとで変えられます 選んでください';
  const group = screen.getByRole('radiogroup', { name: '頻度', description });
  expect(group.getAttribute('aria-required')).toBe('true');
  expect(group.getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByRole<HTMLInputElement>('radio', { name: 'すぐに' }).required).toBe(true);
});

it('defaultValue から始まり、1 つだけ選べる。1 つだけの disabled は選べない', async () => {
  render(<Frequency defaultValue="now" />);
  expect(checked()).toEqual(['now']);
  await userEvent.click(screen.getByText('1 日 1 回'));
  expect(checked()).toEqual(['daily']);
  await userEvent.click(screen.getByText('受け取らない'));
  expect(checked()).toEqual(['daily']);
});

it('value を渡すと、選んでも props のとおりのまま。選んだ値は onChange に渡る', async () => {
  const onChange = vi.fn<(value: string) => void>();
  const props = { onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  const { rerender } = render(<Frequency {...props} value="now" />);
  await userEvent.click(screen.getByText('1 日 1 回'));
  expect(onChange.mock.calls).toEqual([['daily']]);
  expect(checked()).toEqual(['now']);
  rerender(<Frequency {...props} value="daily" />);
  expect(checked()).toEqual(['daily']);
});

it('RadioGroup の disabled は、すべての候補に効く', () => {
  render(<Frequency disabled />);
  for (const r of screen.getAllByRole<HTMLInputElement>('radio')) expect(r.disabled).toBe(true);
});

it('ref・残りの props・className が、それぞれの要素に渡る', () => {
  const [group, radio] = [createRef<HTMLDivElement>(), createRef<HTMLInputElement>()];
  const { container } = render(
    <RadioGroup ref={group} label="頻度" name="freq" data-app="a" className="app" aria-required>
      <Radio ref={radio} value="now" label="すぐに" data-app="b" className="item" />
    </RadioGroup>,
  );
  expect(group.current).toBe(container.firstElementChild);
  expect([group.current!.className, group.current!.dataset.app]).toEqual(['ds-field app', 'a']);
  expect(group.current!.getAttribute('aria-required')).toBe('true');
  expect([radio.current!.name, radio.current!.dataset.app]).toEqual(['freq', 'b']);
  expect(radio.current!.closest('label')!.className).toBe('ds-choice item');
});

it('Radio に name や checked を渡すと型のエラーになる', () => {
  // @ts-expect-error 名前は RadioGroup が持つ（pnpm typecheck が確かめる）
  expect(<Radio value="now" label="すぐに" name="freq" />).toBeTruthy();
  // @ts-expect-error 選択は RadioGroup が持つ（pnpm typecheck が確かめる）
  expect(<Radio value="now" label="すぐに" checked />).toBeTruthy();
});
