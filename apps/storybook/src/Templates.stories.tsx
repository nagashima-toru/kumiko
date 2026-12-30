import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, screen, waitFor, within } from 'storybook/test';
import { FormPage } from '../../../packages/react/templates/FormPage';
import { ListPage } from '../../../packages/react/templates/ListPage';
import type { ListPageProps } from '../../../packages/react/templates/ListPage';
import css from './templates.css?inline';

const meta = {
  title: 'テンプレート',
  parameters: { docs: { disable: true } },
  // Tailwind の既定（preflight）がほかのページに残らないよう、このページを出している間だけ入れる
  decorators: [
    (Story) => (
      <>
        <style>{css}</style>
        <Story />
      </>
    ),
  ],
} satisfies Meta;
export default meta;

const docs = [
  { id: '1', name: '会議の資料', owner: '山田', pages: 12, updatedOn: '2026/12/21' },
  { id: '2', name: '見積もり', owner: '佐藤', pages: 3, updatedOn: '2026/12/18' },
  { id: '3', name: '議事録', owner: '鈴木', pages: 128, updatedOn: '2026/12/24' },
  { id: '4', name: '年間の計画', owner: '山田', pages: 45, updatedOn: '2026/11/30' },
];

/** 見本なので、通信の代わりに画面の中で状態を変える */
function List({ status: first = 'ready', docs: initial = docs }: Partial<ListPageProps>) {
  const [status, setStatus] = useState(first);
  const [rows, setRows] = useState(initial);
  const reload = () => {
    setStatus('loading');
    setTimeout(() => {
      setRows(docs);
      setStatus('ready');
    }, 1000);
  };
  return (
    <ListPage
      status={status}
      docs={rows}
      updatedAt="10:30"
      onReload={reload}
      onCreate={() => {}}
      onEdit={() => {}}
      onDelete={async (ids) => setRows((now) => now.filter((doc) => !ids.includes(doc.id)))}
    />
  );
}

export const ListTemplate: StoryObj = { name: '一覧', render: () => <List /> };

export const ListSelected: StoryObj = {
  name: '一覧（選んだ状態）',
  render: () => <List />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('checkbox', { name: '議事録を選ぶ' }));
    await expect(canvas.getByText('1 件を選択中 / 4 件')).toBeVisible();
  },
};

export const ListDeleted: StoryObj = {
  name: '一覧（削除したあと）',
  render: () => <List />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('checkbox', { name: '議事録を選ぶ' }));
    await userEvent.click(canvas.getByRole('button', { name: '削除' }));
    // ダイアログは body の直下に出るので、画面全体から探す
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: '削除する' }));
    await waitFor(() => expect(canvas.getByRole('checkbox', { name: 'すべて選ぶ' })).toHaveFocus());
    await expect(canvas.queryByText('議事録')).toBeNull();
  },
};

export const ListFiltered: StoryObj = {
  name: '一覧（条件に合うものが無い）',
  render: () => <List />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '絞り込み' }));
    await userEvent.type(canvas.getByRole('searchbox', { name: '名前' }), '請求書');
    await expect(canvas.getByText('条件に合う書類はありません。')).toBeVisible();
  },
};

export const ListEmpty: StoryObj = { name: '一覧（空）', render: () => <List docs={[]} /> };

export const ListError: StoryObj = {
  name: '一覧（エラー）',
  render: () => <List status="error" docs={[]} />,
};

const form = (
  <FormPage
    owners={['山田', '佐藤', '鈴木']}
    onSave={() => new Promise((resolve) => setTimeout(resolve, 1000))}
    onCancel={() => {}}
  />
);

export const FormTemplate: StoryObj = { name: '入力フォーム', render: () => form };

export const FormInvalid: StoryObj = {
  name: '入力フォーム（間違いがある）',
  render: () => form,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '追加する' }));
    await expect(canvas.getByRole('textbox', { name: '名前' })).toHaveFocus();
    await expect(canvas.getByText('担当を選んでください')).toBeVisible();
  },
};
