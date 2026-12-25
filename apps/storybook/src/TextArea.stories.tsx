import { TextArea } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Page } from './Page';

const meta = {
  title: '部品/TextArea',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

export const TextAreaPage: StoryObj = {
  name: 'TextArea',
  render: () => (
    <Page title="TextArea" lead="複数行の入力欄です。右下をつまむと、縦に伸ばせます。">
      <div className="kd-form">
        <TextArea label="メモ" hint="ほかの人には見えません。" />
        <TextArea label="理由" required rows={5} error="理由を入れてください。" />
        <TextArea label="前回のメモ" disabled defaultValue="変えられません" />
      </div>
    </Page>
  ),
};
