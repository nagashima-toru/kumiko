import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { expect, it, vi } from 'vitest';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTrigger,
} from '../src/index.js';
import type { DialogContentProps } from '../src/index.js';

const onOpenChange = vi.fn();

/** 開閉をアプリが持ち、DialogTrigger を使わない画面 */
function Controlled(props: Partial<DialogContentProps>) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>開く</button>
      <button>後ろのボタン</button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange(next);
          setOpen(next);
        }}
      >
        <DialogContent title="項目を追加" {...props}>
          {props.children ?? <DialogClose>キャンセル</DialogClose>}
        </DialogContent>
      </Dialog>
    </>
  );
}

const button = (name: string) => screen.getByRole('button', { name });
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

async function open(props: Partial<DialogContentProps> = {}) {
  onOpenChange.mockClear();
  render(<Controlled {...props} />, { wrapper: StrictMode });
  await userEvent.click(button('開く'));
  return screen.getByRole('dialog');
}

it.each([
  ['Esc', () => userEvent.keyboard('{Escape}')],
  ['覆い', () => userEvent.click(document.querySelector('.ds-dialog-overlay')!)],
  ['右上の閉じるボタン', () => userEvent.click(button('閉じる'))],
  ['DialogClose', () => userEvent.click(button('キャンセル'))],
])('%s で onOpenChange(false) が呼ばれて閉じ、元の要素にフォーカスが戻る', async (_name, close) => {
  await open();
  await close();
  expect(onOpenChange.mock.calls).toEqual([[false]]);
  await closed();
  await waitFor(() => expect(document.activeElement).toBe(button('開く')));
});

it('開くと閉じるボタンにフォーカスが移り、Tab と Shift+Tab で外に出ない', async () => {
  await open();
  expect(document.activeElement).toBe(button('閉じる'));
  await userEvent.tab();
  expect(document.activeElement).toBe(button('キャンセル'));
  await userEvent.tab();
  expect(document.activeElement).toBe(button('閉じる'));
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(button('キャンセル'));
});

it('autoFocus の要素があればそこにフォーカスが移り、閉じると元の要素に戻る', async () => {
  await open({ children: <input aria-label="名前" autoFocus /> });
  expect(document.activeElement).toBe(screen.getByRole('textbox', { name: '名前' }));
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(document.activeElement).toBe(button('開く')));
});

it('DialogTrigger で開いても、閉じるとトリガーにフォーカスが戻る', async () => {
  render(
    <Dialog>
      <DialogTrigger>トリガー</DialogTrigger>
      <DialogContent title="項目を追加">
        <input aria-label="名前" autoFocus />
      </DialogContent>
    </Dialog>,
  );
  await userEvent.click(button('トリガー'));
  expect(document.activeElement).toBe(screen.getByRole('textbox'));
  await userEvent.keyboard('{Escape}');
  await closed();
  await waitFor(() => expect(document.activeElement).toBe(button('トリガー')));
});

it('押してもトリガーにフォーカスが移らないブラウザ（Safari）でも、囲む要素でなくトリガーに戻る', async () => {
  render(
    <main tabIndex={-1}>
      <Dialog>
        <DialogTrigger>トリガー</DialogTrigger>
        <DialogContent title="項目を追加" />
      </Dialog>
    </main>,
  );
  screen.getByRole('main').focus();
  fireEvent.click(button('トリガー'));
  await userEvent.keyboard('{Escape}');
  await closed();
  await waitFor(() => expect(document.activeElement).toBe(button('トリガー')));
});

it('onCloseAutoFocus で止めると、戻す先をアプリが決められる', async () => {
  await open({
    onCloseAutoFocus: (event) => {
      event.preventDefault();
      button('後ろのボタン').focus();
    },
  });
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(document.activeElement).toBe(button('後ろのボタン')));
});

it('見出しが読み上げの名前に、補足が説明になる', async () => {
  const dialog = await open({ description: '補足の 1 行' });
  expect(screen.getByRole('dialog', { name: '項目を追加', description: '補足の 1 行' })).toBe(
    dialog,
  );
  expect(screen.getByRole('heading', { name: '項目を追加' }).nextElementSibling).toBe(
    button('閉じる'),
  );
});

it('補足が無ければ、読み上げの説明を付けない', async () => {
  expect((await open({ description: '' })).hasAttribute('aria-describedby')).toBe(false);
});

it('開いている間、後ろの画面は読み上げの対象から外れ、送れない', async () => {
  await open();
  expect(screen.queryByRole('button', { name: '後ろのボタン' })).toBeNull();
  expect(document.body.hasAttribute('data-scroll-locked')).toBe(true);
  await userEvent.keyboard('{Escape}');
  await closed();
  expect(button('後ろのボタン')).toBeTruthy();
  expect(document.body.hasAttribute('data-scroll-locked')).toBe(false);
});

it('onEscapeKeyDown で止めると、Esc で閉じない', async () => {
  await open({ onEscapeKeyDown: (event) => event.preventDefault() });
  await userEvent.keyboard('{Escape}');
  expect(onOpenChange).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog')).toBeTruthy();
});

it('size・className・closeLabel と、残りの props を渡せる。size の既定は md', async () => {
  const dialog = await open({ className: 'app', closeLabel: 'Close', id: 'add' });
  expect(dialog.className).toBe('ds-dialog ds-dialog-md app');
  expect(dialog.id).toBe('add');
  expect(button('Close')).toBeTruthy();
});

it('title を渡さないと型のエラーになる', () => {
  // @ts-expect-error title は必須（pnpm typecheck が確かめる）
  expect(<DialogContent />).toBeTruthy();
});

it.each([
  ['DialogBody', DialogBody, 'ds-dialog-body'],
  ['DialogFooter', DialogFooter, 'ds-dialog-footer'],
])('%s は渡した props・className・ref を保つ', (_name, Part, base) => {
  const ref = createRef<HTMLDivElement>();
  render(
    <Part ref={ref} id="part" className="app" aria-label="名前" tabIndex={-1}>
      中身
    </Part>,
  );
  const part = screen.getByText('中身');
  expect(part.className).toBe(`${base} app`);
  expect(part.id).toBe('part');
  expect(part.getAttribute('aria-label')).toBe('名前');
  expect(part.tabIndex).toBe(-1);
  expect(ref.current).toBe(part);
});

it('DialogBody は、中身がはみ出している間だけフォーカスを受ける', async () => {
  let resize = () => {};
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  try {
    render(<DialogBody>中身</DialogBody>);
    const body = screen.getByText('中身');
    const width = vi.spyOn(body, 'scrollWidth', 'get').mockReturnValue(100);
    act(() => resize());
    expect(body.getAttribute('tabindex')).toBe('0');
    width.mockReturnValue(0);
    act(() => resize());
    expect(body.hasAttribute('tabindex')).toBe(false);
    // 枠の大きさが変わらず、中身だけが増えたとき
    vi.spyOn(body, 'scrollHeight', 'get').mockReturnValue(100);
    body.append('続き');
    await waitFor(() => expect(body.getAttribute('tabindex')).toBe('0'));
  } finally {
    vi.unstubAllGlobals();
  }
});
