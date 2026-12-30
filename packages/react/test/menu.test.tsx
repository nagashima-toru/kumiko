import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { expect, it, vi } from 'vitest';
import {
  Button,
  Dialog,
  DialogContent,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '../src/index.js';

const onCopy = vi.fn();
const onMove = vi.fn();
const Example = () => (
  <Menu>
    <MenuTrigger asChild>
      <Button>その他</Button>
    </MenuTrigger>
    <MenuContent className="app-menu">
      <MenuItem onSelect={onCopy}>複製</MenuItem>
      <MenuItem disabled onSelect={onMove}>
        移動
      </MenuItem>
      <MenuItem asChild>
        <a href="/history">履歴</a>
      </MenuItem>
      <MenuSeparator />
      <MenuItem danger className="app-item">
        削除
      </MenuItem>
    </MenuContent>
  </Menu>
);
const trigger = () => screen.getByRole('button', { name: 'その他' });
const item = (name: string) => screen.getByRole('menuitem', { name });

it('ボタンの名前がメニューの名前になり、開閉がボタンに伝わる', async () => {
  render(<Example />);
  expect(trigger().getAttribute('aria-expanded')).toBe('false');
  await userEvent.click(trigger());
  const menu = screen.getByRole('menu', { name: 'その他' });
  expect(menu.className).toBe('ds-menu app-menu');
  expect(item('削除').className).toBe('ds-menu-item ds-menu-item-danger app-item');
  expect(item('履歴').getAttribute('href')).toBe('/history');
  expect(screen.getByRole('separator')).toBeTruthy();
});

it('キーボードで開き、選べない項目を飛ばして移り、選ぶと閉じてボタンに戻る', async () => {
  render(<Example />);
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(document.activeElement).toBe(item('複製')));
  await userEvent.keyboard('{ArrowDown}');
  expect(document.activeElement).toBe(item('履歴'));
  await userEvent.keyboard('{ArrowUp}{Enter}');
  expect(onCopy).toHaveBeenCalledOnce();
  expect(screen.queryByRole('menu')).toBeNull();
  await waitFor(() => expect(document.activeElement).toBe(trigger()));
});

it('Esc で閉じるとボタンに戻る。選べない項目は押しても何も起きない', async () => {
  render(<Example />);
  await userEvent.click(trigger());
  await userEvent.click(item('移動'), { pointerEventsCheck: 0 });
  expect(onMove).not.toHaveBeenCalled();
  expect(screen.getByRole('menu')).toBeTruthy();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).toBeNull();
  await waitFor(() => expect(document.activeElement).toBe(trigger()));
});

it('項目からダイアログを開いて閉じると、メニューのボタンに戻る', async () => {
  function WithDialog() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Menu>
          <MenuTrigger asChild>
            <Button>その他</Button>
          </MenuTrigger>
          <MenuContent>
            <MenuItem onSelect={() => setOpen(true)}>削除</MenuItem>
          </MenuContent>
        </Menu>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent title="削除しますか？" />
        </Dialog>
      </>
    );
  }
  render(<WithDialog />);
  await userEvent.click(trigger());
  await userEvent.click(item('削除'));
  const dialog = await screen.findByRole('dialog', { name: '削除しますか？' });
  await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  await waitFor(() => expect(document.activeElement).toBe(trigger()));
  expect(document.body.style.pointerEvents).not.toBe('none');
});

it('Dialog の中では、Esc はメニューだけを閉じる', async () => {
  render(
    <Dialog defaultOpen>
      <DialogContent title="設定">
        <Example />
      </DialogContent>
    </Dialog>,
  );
  await userEvent.click(trigger());
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).toBeNull();
  expect(screen.getByRole('dialog', { name: '設定' })).toBeTruthy();
});

it('開いている間も後ろを読み上げから隠さず、外を押すと閉じる', async () => {
  render(
    <>
      <Example />
      <button>後ろのボタン</button>
    </>,
  );
  await userEvent.click(trigger());
  // 隠れていれば、役割と名前では見つからない
  await userEvent.click(screen.getByRole('button', { name: '後ろのボタン' }));
  expect(screen.queryByRole('menu')).toBeNull();
});

it('ref と残りの props は、それぞれの要素に渡る', async () => {
  const [content, menuItem] = [createRef<HTMLDivElement>(), createRef<HTMLDivElement>()];
  render(
    <Menu defaultOpen>
      <MenuTrigger>その他</MenuTrigger>
      <MenuContent ref={content} data-app="menu">
        <MenuItem ref={menuItem} data-app="item">
          複製
        </MenuItem>
      </MenuContent>
    </Menu>,
  );
  expect(content.current).toBe(screen.getByRole('menu'));
  expect(content.current!.dataset.app).toBe('menu');
  expect(menuItem.current).toBe(item('複製'));
  expect(menuItem.current!.dataset.app).toBe('item');
});

it.each([
  ['MenuTrigger に id', { id: 'app-id' }, {}, {}],
  ['Button に id', {}, { id: 'app-id' }, {}],
  ['MenuContent に aria-labelledby', {}, {}, { 'aria-labelledby': 'app-heading' }],
])(
  '%s を付けても、名前が残り、項目から開いたダイアログを閉じるとボタンに戻る',
  async (_name, triggerProps, buttonProps, contentProps) => {
    function WithDialog() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <h2 id="app-heading">議事録の操作</h2>
          <Menu>
            <MenuTrigger asChild {...triggerProps}>
              <Button {...buttonProps}>その他</Button>
            </MenuTrigger>
            <MenuContent {...contentProps}>
              <MenuItem onSelect={() => setOpen(true)}>削除</MenuItem>
            </MenuContent>
          </Menu>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent title="削除しますか？" />
          </Dialog>
        </>
      );
    }
    render(<WithDialog />);
    await userEvent.click(trigger());
    const name = 'aria-labelledby' in contentProps ? '議事録の操作' : 'その他';
    expect(screen.getByRole('menu', { name })).toBeTruthy();
    await userEvent.click(item('削除'));
    await screen.findByRole('dialog');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
  },
);

it('最初から開いていても、id を付けたボタンの名前がメニューの名前になる', () => {
  render(
    <Menu defaultOpen>
      <MenuTrigger id="app-id">その他</MenuTrigger>
      <MenuContent>
        <MenuItem>複製</MenuItem>
      </MenuContent>
    </Menu>,
  );
  expect(screen.getByRole('menu', { name: 'その他' })).toBeTruthy();
});

it.each([
  ['左', 'click'],
  ['中', 'auxclick'],
] as const)(
  '無効のリンクの項目は、%sボタンで押しても移動せず、メニューも閉じない',
  async (_name, type) => {
    const onClick = vi.fn();
    render(
      <Menu defaultOpen>
        <MenuTrigger>その他</MenuTrigger>
        <MenuContent>
          <MenuItem disabled asChild>
            <a href="/history" onClick={onClick}>
              履歴
            </a>
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    const event = new MouseEvent(type, { bubbles: true, cancelable: true });
    fireEvent(item('履歴'), event);
    expect(event.defaultPrevented).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeTruthy();
  },
);

it('無効でないリンクの項目は、移動を止めない', () => {
  render(
    <Menu defaultOpen>
      <MenuTrigger>その他</MenuTrigger>
      <MenuContent>
        <MenuItem asChild>
          <a href="#history">履歴</a>
        </MenuItem>
      </MenuContent>
    </Menu>,
  );
  const event = createEvent.click(item('履歴'));
  fireEvent(item('履歴'), event);
  expect(event.defaultPrevented).toBe(false);
});

it('Dialog の中で開いたまま覆いを押すと、メニューだけを閉じる。次に押すと Dialog も閉じる', async () => {
  render(
    <Dialog defaultOpen>
      <DialogContent title="設定">
        <Example />
      </DialogContent>
    </Dialog>,
  );
  const overlay = document.querySelector('.ds-dialog-overlay')!;
  await userEvent.click(trigger());
  await userEvent.click(overlay);
  expect(screen.queryByRole('menu')).toBeNull();
  expect(screen.getByRole('dialog', { name: '設定' })).toBeTruthy();
  expect(document.activeElement).toBe(trigger());
  await userEvent.click(overlay);
  expect(screen.queryByRole('dialog')).toBeNull();
});
