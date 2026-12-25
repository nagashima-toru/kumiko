import { TextField } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Page } from './Page';

const meta = {
  title: '部品/TextField',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

export const TextFieldPage: StoryObj = {
  name: 'TextField',
  render: () => (
    <Page
      title="TextField"
      lead="1 行の入力欄です。ラベル・補足・エラーの文が、読み上げでも欄に結び付きます。"
    >
      <div className="kd-form">
        <TextField label="件名" placeholder="例: 会議の資料" />
        <TextField label="メール" hint="お知らせを送るときに使います。" type="email" />
        <TextField label="名前" required />
        <TextField label="金額" required defaultValue="abc" error="数字で入れてください。" />
        <TextField label="会員番号" disabled defaultValue="変えられません" />
        <TextField label="一覧を検索" labelHidden type="search" placeholder="一覧を検索" />
      </div>
    </Page>
  ),
};
