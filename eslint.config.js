import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

import kumiko from './packages/lint-config/src/eslint-plugin.js';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/coverage/**', '**/storybook-static/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,mjs,ts,tsx}'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
  // アプリに配る規則（@kumiko-ds/lint-config）を、このリポジトリの JSX にも使う。
  // primitive の一覧は渡さない（build 前に lint するため。CSS の primitive は stylelint が見る）
  {
    files: ['**/*.{jsx,tsx}'],
    plugins: { kumiko },
    rules: { 'kumiko/no-raw-color-class': 'error' },
  },
);
