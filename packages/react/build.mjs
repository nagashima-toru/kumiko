// dist/ を作る前半。dist を空にして、src/ の部品ごとの CSS を dist/styles.css にまとめ、画面のテンプレートを写す（JS と型は後半の tsc が出す）
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HEADER =
  '/* 自動生成ファイル。直接編集しない（packages/react/src を編集して build する）。 */\n';

/**
 * srcDir の下の CSS を、パスの順に 1 つにつなぐ（どの環境でも同じ順になるよう、ロケールに依らない順で並べる）
 * @param {string} srcDir
 * @param {string} distDir
 */
export function buildStyles(srcDir, distDir) {
  const files = readdirSync(srcDir, { recursive: true, encoding: 'utf8' })
    .map((file) => file.split(path.sep).join('/'))
    .filter((file) => file.endsWith('.css'))
    .sort();
  const parts = files.map((file) => {
    const css = readFileSync(path.join(srcDir, file), 'utf8').trim();
    // レイヤーに入れ忘れるとアプリの Tailwind のクラスに勝ってしまい、@import はつなぐと効かなくなる
    if (!/^(\/\*[\s\S]*?\*\/\s*)*@layer components\s*\{/.test(css)) {
      throw new Error(
        `${file}: 部品の CSS は @layer components { … } で始める（@import は使わない）`,
      );
    }
    return `/* ${file} */\n${css}\n`;
  });
  mkdirSync(distDir, { recursive: true });
  writeFileSync(path.join(distDir, 'styles.css'), [HEADER, ...parts].join('\n'));
}

/**
 * 画面のテンプレートを、先頭に版を付けて写す（アプリに写したあとも、どの版の例かが分かるように）
 * @param {string} templatesDir
 * @param {string} distDir
 * @param {string} version
 */
export function copyTemplates(templatesDir, distDir, version) {
  const out = path.join(distDir, 'templates');
  mkdirSync(out, { recursive: true });
  for (const file of readdirSync(templatesDir)) {
    const text = readFileSync(path.join(templatesDir, file), 'utf8');
    writeFileSync(path.join(out, file), `// @kumiko-ds/react ${version} のテンプレート\n${text}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.dirname(fileURLToPath(import.meta.url));
  const dist = path.join(root, 'dist');
  rmSync(dist, { recursive: true, force: true });
  buildStyles(path.join(root, 'src'), dist);
  const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  copyTemplates(path.join(root, 'templates'), dist, version);
}
