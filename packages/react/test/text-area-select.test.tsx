import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { Select, TextArea } from '../src/index.js';

const texts = { hint: '補足の文', error: 'エラーの文', className: 'app' };
const described = { name: '項目', description: '補足の文 エラーの文' };

it('TextArea は、ラベルが名前に、補足とエラーが説明になり、props と ref が textarea に渡る', () => {
  const ref = createRef<HTMLTextAreaElement>();
  const { container } = render(
    <TextArea ref={ref} label="項目" {...texts} maxLength={10} rows={undefined} />,
  );
  const textarea = screen.getByRole<HTMLTextAreaElement>('textbox', described);
  expect(ref.current).toBe(textarea);
  expect([textarea.rows, textarea.maxLength]).toEqual([3, 10]);
  expect(textarea.classList.contains('app')).toBe(false);
  expect(container.firstElementChild!.className).toBe('ds-field app');
});

it('Select は、ラベルが名前に、補足とエラーが説明になり、props と ref が select に渡る', () => {
  const ref = createRef<HTMLSelectElement>();
  const { container } = render(<Select ref={ref} label="項目" {...texts} name="sort" />);
  const select = screen.getByRole<HTMLSelectElement>('combobox', described);
  expect(ref.current).toBe(select);
  expect(select.name).toBe('sort');
  expect(select.classList.contains('app')).toBe(false);
  expect(container.firstElementChild!.className).toBe('ds-field app');
});

it('Select で候補を選ぶと onChange が呼ばれる', async () => {
  const onChange = vi.fn((event: { target: { value: string } }) => event.target.value);
  render(
    <Select label="並び替え" onChange={onChange}>
      <option value="new">新しい順</option>
      <option value="old">古い順</option>
    </Select>,
  );
  await userEvent.selectOptions(screen.getByRole('combobox'), '古い順');
  expect(onChange.mock.results.map((result) => result.value)).toEqual(['old']);
});

it('Select に multiple を渡すと型のエラーになる', () => {
  // @ts-expect-error 1 つを選ぶ欄だけにする（pnpm typecheck が確かめる）
  expect(<Select label="項目" multiple />).toBeTruthy();
});
