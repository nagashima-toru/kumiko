import { TextField } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Page } from './Page';

const meta = {
  title: '部品/TextField',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

// 何が間違いかはアプリが決める。正しく入れたら、アプリが error を渡すのをやめる
function Amount() {
  const [amount, setAmount] = useState('abc');
  return (
    <TextField
      label="金額"
      required
      value={amount}
      onChange={(e) => setAmount(e.target.value)}
      error={!/^\d+$/.test(amount.normalize('NFKC')) && '数字で入れてください。'}
    />
  );
}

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
        <Amount />
        <TextField label="会員番号" disabled defaultValue="変えられません" />
        <TextField label="一覧を検索" labelHidden type="search" placeholder="一覧を検索" />
      </div>
    </Page>
  ),
};
