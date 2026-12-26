import { Radio, RadioGroup } from '@kumiko-ds/react';
import type { RadioGroupProps } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { useState } from 'react';
import { Page } from './Page';

const meta = {
  title: '部品/RadioGroup',
  component: RadioGroup,
  subcomponents: { Radio },
  // 見本は決まった組み合わせで見せるので、効かない操作欄は出さない
  parameters: { docs: { disable: true }, controls: { disable: true } },
} satisfies Meta;
export default meta;

const Frequency = (props: Omit<RadioGroupProps, 'children'>) => (
  <RadioGroup {...props}>
    <Radio value="now" label="すぐに" />
    <Radio value="daily" label="1 日 1 回" />
  </RadioGroup>
);

// 何が間違いかはアプリが決める。正しく入れたら、アプリが error を渡すのをやめる
function RequiredFrequency() {
  const [frequency, setFrequency] = useState<string>();
  return (
    <Frequency
      label="確認の頻度"
      required
      onChange={(e) => setFrequency(e.target.value)}
      error={!frequency && 'どちらかを選んでください。'}
    />
  );
}

export const RadioGroupPage: StoryObj = {
  name: 'RadioGroup',
  render: () => (
    <Page
      title="RadioGroup"
      lead="少ない候補から 1 つを選びます。候補が多いときは Select を使います。"
    >
      <div className="kd-form">
        <Frequency label="通知の頻度" defaultValue="now" />
        <Frequency label="まとめの頻度" hint="あとで変えられます。" defaultValue="daily" />
        <RequiredFrequency />
        <Frequency label="変えられない設定" disabled defaultValue="now" />
        <RadioGroup label="一部だけ選べない設定" defaultValue="mail">
          <Radio value="mail" label="メール" />
          <Radio value="phone" label="電話（準備中）" disabled />
        </RadioGroup>
      </div>
    </Page>
  ),
};

export const SelectedRadio: StoryObj = {
  name: '選んだあと',
  render: () => (
    <Page
      title="RadioGroup"
      lead="上の候補だけを選び直した直後の状態です。下の選択は変わりません。"
    >
      <div className="kd-form">
        <Frequency label="通知の頻度" defaultValue="now" />
        <Frequency label="まとめの頻度" defaultValue="now" />
      </div>
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    const [first, second] = canvas.getAllByRole('radio', { name: '1 日 1 回' });
    await userEvent.click(canvas.getAllByText('1 日 1 回')[0]!);
    await expect(first).toBeChecked();
    await expect(second).not.toBeChecked();
  },
};
