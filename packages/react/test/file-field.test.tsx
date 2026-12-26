import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { FileField } from '../src/index.js';

const input = () => screen.getByLabelText<HTMLInputElement>('添付');
const names = () => Array.from(input().files!, (file) => file.name);
const files = ['a.pdf', 'b.pdf'].map((name) => new File(['x'], name));

it('ラベルが読み上げの名前に、補足とエラーが説明になる', () => {
  render(<FileField label="添付" hint="10MB まで" error="選んでください" required />);
  const described = input().getAttribute('aria-describedby')!.split(' ');
  expect(described.map((id) => document.getElementById(id)!.textContent)).toEqual([
    '10MB まで',
    '選んでください',
  ]);
  expect([input().getAttribute('aria-invalid'), input().required]).toEqual(['true', true]);
});

it('ファイルを選ぶと onChange が呼ばれる。multiple のときだけ複数を選べる', async () => {
  const onChange = vi.fn();
  const { rerender } = render(<FileField label="添付" onChange={onChange} />);
  await userEvent.upload(input(), files);
  expect(onChange).toHaveBeenCalledOnce();
  expect(names()).toEqual(['a.pdf']);
  rerender(<FileField label="添付" onChange={onChange} multiple />);
  await userEvent.upload(input(), files);
  expect(names()).toEqual(['a.pdf', 'b.pdf']);
});

it('disabled のとき選べない', async () => {
  render(<FileField label="添付" disabled />);
  await userEvent.upload(input(), files);
  expect(names()).toEqual([]);
});

it('ref と残りの props は input に、className は一番外に渡る', () => {
  const ref = createRef<HTMLInputElement>();
  const { container } = render(<FileField ref={ref} label="添付" accept=".pdf" className="app" />);
  expect(ref.current).toBe(input());
  expect([ref.current!.type, ref.current!.accept]).toEqual(['file', '.pdf']);
  expect(container.firstElementChild!.className).toBe('ds-field app');
});

it('type や value を渡すと型のエラーになる', () => {
  // @ts-expect-error ファイルの欄だけにする（pnpm typecheck が確かめる）
  expect(<FileField label="添付" type="text" />).toBeTruthy();
  // @ts-expect-error アプリは値を入れられない（pnpm typecheck が確かめる）
  expect(<FileField label="添付" value="a.pdf" />).toBeTruthy();
  // @ts-expect-error アプリは値を入れられない（pnpm typecheck が確かめる）
  expect(<FileField label="添付" defaultValue="a.pdf" />).toBeTruthy();
  // @ts-expect-error ファイルの欄には効かない（pnpm typecheck が確かめる）
  expect(<FileField label="添付" readOnly />).toBeTruthy();
});
