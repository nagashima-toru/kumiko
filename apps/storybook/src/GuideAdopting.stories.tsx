import type { Meta, StoryObj } from '@storybook/react-vite';
import markdown from '@kumiko-ds/docs/adopting.md?raw';
import { Guide } from './Guide';

const meta = {
  id: 'guide-adopting',
  title: 'ガイド/アプリへの取り込み方',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

export const Page: StoryObj = {
  name: 'アプリへの取り込み方',
  render: () => <Guide name="adopting" markdown={markdown} />,
};
