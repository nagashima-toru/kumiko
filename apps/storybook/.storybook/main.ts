import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import type { StorybookConfig } from '@storybook/react-vite';
import type { Plugin } from 'vite';

import { readGuides } from '../../../packages/docs/src/guides.js';

const docs = fileURLToPath(new URL('../../../docs/', import.meta.url));
const docsDist = new URL('../../../packages/docs/dist/', import.meta.url);

/** dev の間に docs/ のガイドを直したら、ページが読む packages/docs/dist に写し直す */
const syncGuides: Plugin = {
  name: 'kumiko-sync-guides',
  apply: 'serve',
  configureServer({ watcher, config }) {
    watcher.add(docs);
    watcher.on('all', (_event, path) => {
      if (!path.startsWith(docs)) return;
      try {
        for (const [name, text] of readGuides()) writeFileSync(new URL(name, docsDist), text);
      } catch (error) {
        // リンク切れなど。書きかけのこともあるので、dev は止めない
        config.logger.error(String(error));
      }
    });
  },
};

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  storySorts: [
    {
      order: [
        'ガイド',
        ['画面を作る前に', 'アプリへの取り込み方', '画面の配置の型', '画面の確かめ方'],
        'アクセシビリティの基準',
        'トークン',
        ['色', '文字', '余白', '角丸', '影', '画面幅'],
        '部品',
        'テンプレート',
      ],
    },
  ],
  // llms.txt・ガイドの Markdown（@kumiko-ds/docs の build が docs/ から作る）・部品の一覧もサイトに置く
  staticDirs: [
    '../public',
    { from: '../../../packages/docs/dist', to: '/guides' },
    { from: '../../../packages/react/dist/components.json', to: '/components.json' },
  ],
  framework: '@storybook/react-vite',
  core: { disableTelemetry: true },
  // GitHub Pages の公開では STORYBOOK_BASE=/kumiko/ を渡す（ローカルは /）
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    base: process.env.STORYBOOK_BASE ?? '/',
    plugins: [...(viteConfig.plugins ?? []), syncGuides, tailwindcss()],
  }),
};

export default config;
