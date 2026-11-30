// アプリ・部品の CSS が primitive の CSS 変数（--ds-color-blue-600 など）を直接使わないよう検出する。
// primitive の一覧は packages/tokens/src/primitive の JSON から作るので、トークンを足しても設定は変えなくてよい。
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const primitiveDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'packages/tokens/src/primitive',
);

/** DTCG の JSON から、葉（$value を持つノード）のパスを集める */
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

// --ds-color-blue-600 は禁止、--ds-color-blue-600-x のような別名や semantic の --ds-color-text-primary は許す
const primitiveVar = new RegExp(`--ds-(?:${primitiveNames.join('|')})(?![\\w-])`);

export default {
  ignoreFiles: ['**/dist/**', '**/node_modules/**', '**/storybook-static/**'],
  rules: {
    'declaration-property-value-disallowed-list': [
      { '/.*/': [primitiveVar] },
      {
        message: (property, value) =>
          `primitive の CSS 変数は直接使えません（${property}: ${value}）。semantic のトークンを使ってください`,
      },
    ],
  },
};
