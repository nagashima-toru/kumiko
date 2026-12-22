// リポジトリの docs/ の Markdown（正本）から、配布する dist/ を作る
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

import { readGuides } from './src/guides.js';

const dist = new URL('./dist/', import.meta.url);
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const [name, text] of readGuides()) {
  writeFileSync(new URL(name, dist), text);
}
