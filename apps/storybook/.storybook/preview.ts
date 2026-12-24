import type { Preview } from '@storybook/react-vite';
import '@kumiko-ds/tokens/tokens.css';
import '@kumiko-ds/tokens/base.css';
import '@kumiko-ds/react/styles.css';
import '../src/docs.css';

const preview: Preview = {
  // ツールバーで light / dark を切り替える。kumiko の dark は html の data-theme="dark" で上書きする
  globalTypes: {
    theme: {
      description: 'テーマ',
      toolbar: {
        title: 'テーマ',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'light' },
          { value: 'dark', title: 'dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    (Story, context) => {
      const root = document.documentElement;
      if (context.globals.theme === 'dark') root.dataset.theme = 'dark';
      else delete root.dataset.theme;
      return Story();
    },
  ],
  parameters: {
    layout: 'fullscreen',
  },
};

export default preview;
