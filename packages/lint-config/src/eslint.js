// ESLint の共有設定（flat config）。アプリの eslint.config.js に並べて使う。
// primitive の名前の一覧は、入れている @kumiko-ds/tokens の版のものを使う。
// JSX・TSX を読むパーサー（typescript-eslint など）の設定はアプリの側で行う。
import { primitiveNames } from '@kumiko-ds/tokens';

import plugin from './eslint-plugin.js';

/** @type {import('eslint').Linter.Config[]} */
const config = [
  {
    name: 'kumiko/no-raw-color-class',
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    plugins: { kumiko: plugin },
    rules: {
      'kumiko/no-raw-color-class': ['error', { primitiveNames: [...primitiveNames] }],
    },
  },
];

export default config;
