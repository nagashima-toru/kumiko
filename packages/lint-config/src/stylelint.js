// stylelint の共有設定。アプリの stylelint.config.js で extends して使う。
// primitive の名前の一覧は、入れている @kumiko-ds/tokens の版のものを使う（トークンが増えても、この設定は変えなくてよい）。
import { primitiveNames } from '@kumiko-ds/tokens';

import plugin, { ruleName } from './stylelint-plugin.js';

/** @type {import('stylelint').Config} */
const config = {
  plugins: [plugin],
  rules: {
    [ruleName]: [true, { primitiveNames: [...primitiveNames] }],
  },
};

export default config;
