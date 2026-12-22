import type { Meta, StoryObj } from '@storybook/react-vite';
import markdown from '@kumiko-ds/docs/layout.md?raw';
import { Guide } from './Guide';

const meta = {
  id: 'guide-layout',
  title: 'ガイド/画面の配置の型',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

export const Page: StoryObj = {
  name: '画面の配置の型',
  render: () => <Guide name="layout" markdown={markdown} />,
};
