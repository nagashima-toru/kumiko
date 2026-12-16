// このリポジトリの CSS が primitive の CSS 変数（--ds-color-blue-600 など）を直接使わないよう検出する。
// 規則はアプリに配る @kumiko-ds/lint-config と同じもの（kumiko/no-primitive-var）を使う。
// primitive の一覧は、build を待たずに lint できるよう packages/tokens/src/primitive の JSON から作る
// （配る一覧と同じになることを packages/lint-config のテストで確かめる）。トークンを足しても設定は変えなくてよい。
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import plugin, { ruleName } from './packages/lint-config/src/stylelint-plugin.js';

const primitiveDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'packages/tokens/src/primitive',
);

/**
 * DTCG の JSON から、葉（$value を持つノード）のパスを集める
 * @param {unknown} node
 * @param {string[]} [trail]
 * @returns {string[][]}
 */
function leafPaths(node, trail = []) {
  if (node && typeof node === 'object' && '$value' in node) return [trail];
  return Object.entries(node ?? {})
    .filter(([key]) => !key.startsWith('$'))
    .flatMap(([key, child]) => leafPaths(child, [...trail, key]));
}

export const primitiveNames = readdirSync(primitiveDir)
  .filter((file) => file.endsWith('.json'))
  .flatMap((file) => leafPaths(JSON.parse(readFileSync(path.join(primitiveDir, file), 'utf8'))))
  .map((trail) => trail.join('-'));

export default {
  ignoreFiles: ['**/dist/**', '**/node_modules/**', '**/storybook-static/**'],
  plugins: [plugin],
  rules: {
    [ruleName]: [true, { primitiveNames }],
  },
};
