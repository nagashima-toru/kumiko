// 配るガイドを変えた PR に changeset があるかを確かめる（.github/workflows/docs-changeset.yml で使う）。
// docs/ はパッケージの外にあり、changesets は変更に気づかないため。
// 使い方: node packages/docs/check-changeset.mjs <比べる元のコミット>
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { isChangesetMissing } from './src/changeset.js';

const base = process.argv[2];
if (!base) throw new Error('比べる元のコミットを渡してください');

const root = join(import.meta.dirname, '../..');
/** @type {{ name: string }} */
const { name } = JSON.parse(readFileSync(join(import.meta.dirname, 'package.json'), 'utf8'));

/** @param {string[]} options */
const diff = (...options) =>
  execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', ...options, base, 'HEAD'], {
    cwd: root,
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean);

const changesets = diff('--diff-filter=AM')
  .filter((path) => /^\.changeset\/[^/]+\.md$/.test(path))
  .map((path) => readFileSync(join(root, path), 'utf8'));

if (isChangesetMissing(diff(), changesets, name)) {
  console.error(
    [
      `配るガイド（docs/*.md か packages/docs/README.md）を変えていますが、${name} の changeset がありません。`,
      `- npm に出す変更なら: pnpm changeset で ${name} を選ぶ`,
      '- 出さなくてよい変更（誤字など）なら: PR にラベル no-docs-release を付ける',
    ].join('\n'),
  );
  process.exit(1);
}
