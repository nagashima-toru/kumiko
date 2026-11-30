import type { Preview } from '@storybook/react-vite';
import '@kumiko-ds/tokens/tokens.css';
import '../src/docs.css';

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
    options: {
      storySort: {
        order: [
          'アクセシビリティの基準',
          'トークン',
          ['色', '文字', '余白', '角丸', '影', '画面幅'],
        ],
      },
    },
  },
};

export default preview;
