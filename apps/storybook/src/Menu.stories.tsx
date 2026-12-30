import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@kumiko-ds/react';
import type { MenuContentProps } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, screen, waitFor, within } from 'storybook/test';
import { Page, Section } from './Page';

const meta = {
  title: '部品/Menu',
  component: Menu,
  subcomponents: { MenuTrigger, MenuContent, MenuItem, MenuSeparator },
  parameters: { docs: { disable: true } },
} satisfies Meta<typeof Menu>;
export default meta;

/** 操作をまとめたメニューと、削除の確かめ */
function FileMenu({
  label = 'その他',
  align,
}: {
  label?: string;
  align?: MenuContentProps['align'];
}) {
  const [done, setDone] = useState('');
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="kd-buttons">
      <Menu>
        <MenuTrigger asChild>
          <Button aria-label={label === '…' ? '議事録のその他の操作' : undefined}>{label}</Button>
        </MenuTrigger>
        <MenuContent align={align}>
          <MenuItem onSelect={() => setDone('複製しました')}>複製</MenuItem>
          <MenuItem disabled>移動</MenuItem>
          <MenuItem asChild>
            <a href="https://github.com/nagashima-toru/kumiko" target="_blank" rel="noreferrer">
              リポジトリを開く
            </a>
          </MenuItem>
          <MenuSeparator />
          <MenuItem danger onSelect={() => setConfirming(true)}>
            削除
          </MenuItem>
        </MenuContent>
      </Menu>
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent title="議事録を削除しますか？" size="sm">
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">キャンセル</Button>
            </DialogClose>
            <Button
              variant="danger"
              onClick={() => {
                setDone('削除しました');
                setConfirming(false);
              }}
            >
              削除する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <span role="status">{done}</span>
    </div>
  );
}

export const MenuPage: StoryObj = {
  name: 'Menu',
  render: () => (
    <Page
      title="Menu"
      lead="並べきれない操作を「その他」にまとめます。↑↓ で移り、Enter で決めます。"
    >
      <Section title="ふつう" note="「移動」は無効の項目、「削除」は危険な操作です。">
        <FileMenu />
      </Section>
      <Section title="記号だけのボタン" note="何の操作かが分かる名前を、aria-label で付けます。">
        <FileMenu label="…" align="end" />
      </Section>
    </Page>
  ),
};

export const OpenMenu: StoryObj = {
  name: '開いた状態',
  render: () => (
    <Page title="Menu" lead="ボタンを押して開き、↓ で次の項目に移った状態です。">
      <FileMenu />
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'その他' }));
    // メニューは body の直下に出るので、画面全体から探す
    const menu = await screen.findByRole('menu', { name: 'その他' });
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect(within(menu).getByRole('menuitem', { name: 'リポジトリを開く' })).toHaveFocus();
  },
};

export const ConfirmDelete: StoryObj = {
  name: '削除を確かめて、やめた状態',
  render: () => (
    <Page
      title="Menu"
      lead="確かめのダイアログを閉じると、メニューのボタンにフォーカスが戻ります。"
    >
      <FileMenu />
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'その他' });
    await userEvent.click(button);
    await userEvent.click(await screen.findByRole('menuitem', { name: '削除' }));
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'キャンセル' }));
    await waitFor(() => expect(button).toHaveFocus());
  },
};

export const InDialog: StoryObj = {
  name: 'ダイアログの中',
  render: () => (
    <Page title="Menu" lead="ダイアログの中で開き、Esc でメニューだけを閉じた状態です。">
      <Dialog defaultOpen>
        <DialogContent title="書類" size="sm">
          <FileMenu />
        </DialogContent>
      </Dialog>
    </Page>
  ),
  play: async ({ userEvent }) => {
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'その他' }));
    await screen.findByRole('menu');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    await expect(screen.getByRole('dialog', { name: '書類' })).toBeVisible();
  },
};
