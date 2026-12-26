import { Select } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Page } from './Page';

const meta = {
  title: '部品/Select',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

// 何が間違いかはアプリが決める。正しく入れたら、アプリが error を渡すのをやめる
function Team() {
  const [team, setTeam] = useState('');
  return (
    <Select
      label="担当"
      required
      value={team}
      onChange={(e) => setTeam(e.target.value)}
      error={!team && '担当を選んでください。'}
    >
      <option value="">選んでください</option>
      <option>営業</option>
      <option>開発</option>
    </Select>
  );
}

export const SelectPage: StoryObj = {
  name: 'Select',
  render: () => (
    <Page
      title="Select"
      lead="決まった候補から 1 つを選ぶ欄です。候補の一覧は、ブラウザ標準のものが開きます。"
    >
      <div className="kd-form">
        <Select label="並び替え">
          <option>新しい順</option>
          <option>古い順</option>
        </Select>
        <Team />
        <Select label="状態" disabled>
          <option>変えられません</option>
        </Select>
      </div>
    </Page>
  ),
};
