import type { Meta, StoryObj } from '@storybook/react-vite';
import markdown from '@kumiko-ds/docs/agents.md?raw';
import { Guide } from './Guide';

const meta = {
  id: 'guide-agents',
  title: 'ガイド/画面を作る前に',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

export const Page: StoryObj = {
  name: '画面を作る前に',
  render: () => <Guide name="agents" markdown={markdown} />,
};
