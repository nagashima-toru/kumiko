import { Select } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Page } from './Page';

const meta = {
  title: '部品/Select',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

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
        <Select label="担当" required error="担当を選んでください。">
          <option value="">選んでください</option>
          <option>営業</option>
          <option>開発</option>
        </Select>
        <Select label="状態" disabled>
          <option>変えられません</option>
        </Select>
      </div>
    </Page>
  ),
};
