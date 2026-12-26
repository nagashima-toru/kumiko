import { TextArea } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Page } from './Page';

const meta = {
  title: '部品/TextArea',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

// 何が間違いかはアプリが決める。正しく入れたら、アプリが error を渡すのをやめる
function Reason() {
  const [reason, setReason] = useState('');
  return (
    <TextArea
      label="理由"
      required
      rows={5}
      value={reason}
      onChange={(e) => setReason(e.target.value)}
      error={!reason.trim() && '理由を入れてください。'}
    />
  );
}

export const TextAreaPage: StoryObj = {
  name: 'TextArea',
  render: () => (
    <Page title="TextArea" lead="複数行の入力欄です。右下をつまむと、縦に伸ばせます。">
      <div className="kd-form">
        <TextArea label="メモ" hint="ほかの人には見えません。" />
        <Reason />
        <TextArea label="前回のメモ" disabled defaultValue="変えられません" />
      </div>
    </Page>
  ),
};
