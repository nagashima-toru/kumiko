import { Switch } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Page, Section } from './Page';

const meta = {
  title: '部品/Switch',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

export const SwitchPage: StoryObj = {
  name: 'Switch',
  render: () => (
    <Page
      title="Switch"
      lead="押すとすぐに効く設定の、オンとオフを切り替えます。ラベルを押しても切り替わります。"
    >
      {[false, true].map((disabled) => (
        <Section key={String(disabled)} title={disabled ? '無効' : 'ふつう'}>
          <div className="kd-form">
            <Switch label="通知を受け取る" disabled={disabled} />
            <Switch label="自動で保存する" defaultChecked disabled={disabled} />
          </div>
        </Section>
      ))}
    </Page>
  ),
};

export const ToggledSwitch: StoryObj = {
  name: '切り替えたあと',
  render: () => (
    <Page title="Switch" lead="ラベルを押してオンにした直後の状態です。">
      <Switch label="通知を受け取る" />
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('switch', { name: '通知を受け取る' });
    await expect(input).not.toBeChecked();
    await userEvent.click(canvas.getByText('通知を受け取る'));
    await expect(input).toBeChecked();
  },
};
