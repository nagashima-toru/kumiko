import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  // llms.txt と、ガイドの Markdown（@kumiko-ds/docs の build が docs/ から作る）もサイトに置く
  staticDirs: ['../public', { from: '../../../packages/docs/dist', to: '/guides' }],
  framework: '@storybook/react-vite',
  core: { disableTelemetry: true },
  // GitHub Pages の公開では STORYBOOK_BASE=/kumiko/ を渡す（ローカルは /）
  viteFinal: (viteConfig) => ({ ...viteConfig, base: process.env.STORYBOOK_BASE ?? '/' }),
};

export default config;
