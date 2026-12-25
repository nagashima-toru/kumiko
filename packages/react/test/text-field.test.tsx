import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { expect, it } from 'vitest';
import { TextField } from '../src/index.js';

it('ラベルが読み上げの名前に、補足とエラーが説明になる。渡した aria-describedby も残る', () => {
  render(
    <>
      <p id="note">共通の注意</p>
      <TextField
        label="メール"
        hint="お知らせを送ります"
        error="形が違います"
        aria-describedby="note"
      />
    </>,
  );
  const description = '共通の注意 お知らせを送ります 形が違います';
  expect(screen.getByRole('textbox', { name: 'メール', description })).toBeTruthy();
});

it('error があるときだけ aria-invalid が付く', () => {
  const { rerender } = render(<TextField label="名前" error="入れてください" />);
  const input = screen.getByRole('textbox');
  expect(input.getAttribute('aria-invalid')).toBe('true');
  rerender(<TextField label="名前" error="" />);
  expect(input.hasAttribute('aria-invalid')).toBe(false);
});

it('labelHidden でも読み上げの名前が残り、必須の文字は見えるが名前に入らない', () => {
  render(<TextField label="一覧を検索" labelHidden required requiredLabel="Required" />);
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: '一覧を検索' }).required).toBe(true);
  const mark = screen.getByText('Required');
  expect(mark.getAttribute('aria-hidden')).toBe('true');
  expect(mark.closest('.ds-field-label-hidden')).toBeNull();
});

it('ref と残りの props は input に、className は一番外に渡る', async () => {
  const ref = createRef<HTMLInputElement>();
  const { container } = render(
    <TextField ref={ref} label="電話" id="tel" type="tel" className="app" />,
  );
  const input = screen.getByRole('textbox', { name: '電話' });
  expect(ref.current).toBe(input);
  expect([input.id, input.getAttribute('type')]).toEqual(['tel', 'tel']);
  expect(container.firstElementChild!.className).toBe('ds-field app');
  await userEvent.click(screen.getByText('電話'));
  expect(document.activeElement).toBe(input);
});

it('label を渡さないと型のエラーになる', () => {
  // @ts-expect-error label は必須（pnpm typecheck が確かめる）
  expect(<TextField />).toBeTruthy();
});
