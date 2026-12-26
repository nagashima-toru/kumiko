import {
  Button,
  Combobox,
  Dialog,
  DialogBody,
  DialogContent,
  DialogTrigger,
} from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { useState } from 'react';
import { Page } from './Page';

const meta = {
  title: '部品/Combobox',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

const names = [
  '山田 花子',
  '山本 健',
  '佐藤 学',
  '鈴木 葵',
  '高橋 直',
  '田中 遥',
  '伊藤 誠',
  '中村 結',
];
const options = [
  ...names.map((label, i) => ({ value: String(i), label })),
  { value: 'off', label: '小林 望（休職中）', disabled: true },
];

// 何が間違いかはアプリが決める。正しく入れたら、アプリが error を渡すのをやめる
function Approver() {
  const [approver, setApprover] = useState<string | null>(null);
  return (
    <Combobox
      label="承認する人"
      required
      options={options}
      value={approver}
      onValueChange={setApprover}
      error={!approver && '選んでください。'}
    />
  );
}

export const ComboboxPage: StoryObj = {
  name: 'Combobox',
  render: () => (
    <Page title="Combobox" lead="文字を入れて候補を絞り込み、1 つを選ぶ欄です。">
      <div className="kd-form">
        <Combobox label="担当" options={options} placeholder="例: 山田" />
        <Combobox label="確認する人" hint="1 人だけ選べます。" options={options} defaultValue="1" />
        <Approver />
        <Combobox label="変えられない欄" disabled options={options} defaultValue="2" />
      </div>
    </Page>
  ),
};

export const Filtered: StoryObj = {
  name: '絞り込んだ状態',
  render: () => (
    <Page title="Combobox" lead="「山」と入れた直後の状態です。↑↓ で移り、Enter で決めます。">
      <div className="kd-form">
        <Combobox label="担当" options={options} defaultValue="1" />
      </div>
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('combobox', { name: '担当' });
    await userEvent.clear(input);
    await userEvent.type(input, '山');
    // 一覧は body の直下に出るので、canvas ではなく画面全体から探す
    await expect(await screen.findAllByRole('option')).toHaveLength(2);
  },
};

export const NotFound: StoryObj = {
  name: '見つからないとき',
  render: () => (
    <Page title="Combobox" lead="当てはまる候補が無い文字を入れた直後の状態です。">
      <div className="kd-form">
        <Combobox label="担当" options={options} />
      </div>
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('combobox', { name: '担当' }), '渡辺');
    await expect(await screen.findByRole('listbox')).toHaveTextContent('見つかりません');
  },
};

export const InDialog: StoryObj = {
  name: 'ダイアログの中',
  render: () => (
    <Page title="Combobox" lead="一覧は面の端で切れません。Esc は一覧だけを閉じます。">
      <Dialog>
        <DialogTrigger asChild>
          <Button>担当を変える</Button>
        </DialogTrigger>
        <DialogContent title="担当を変える" size="sm">
          <DialogBody>
            <Combobox label="担当" options={options} defaultValue="1" autoFocus />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '担当を変える' }));
    const input = await screen.findByRole('combobox', { name: '担当' });
    await userEvent.type(input, '山');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    await userEvent.click(input);
    await expect(await screen.findAllByRole('option')).toHaveLength(options.length);
  },
};
