import type { Meta, StoryObj } from '@storybook/react-vite';
import markdown from '@kumiko-ds/docs/checking.md?raw';
import { Guide } from './Guide';

const meta = {
  id: 'guide-checking',
  title: 'ガイド/画面の確かめ方',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

export const Page: StoryObj = {
  name: '画面の確かめ方',
  render: () => <Guide name="checking" markdown={markdown} />,
};
