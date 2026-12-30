// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { buildStyles, copyTemplates } from '../build.mjs';

let root: string;
const src = () => path.join(root, 'src');
const styles = () => {
  buildStyles(src(), path.join(root, 'dist'));
  return readFileSync(path.join(root, 'dist/styles.css'), 'utf8');
};

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'kumiko-react-'));
  mkdirSync(path.join(src(), 'nested'), { recursive: true });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

it('src の部品ごとの CSS を、パスの順に dist/styles.css にまとめる', () => {
  const b = '@layer components {\n  .ds-b {\n    color: var(--ds-color-text-primary);\n  }\n}';
  const a = b.replace('.ds-b', '.ds-a');
  writeFileSync(path.join(src(), 'nested/b.css'), `${b}\n`);
  writeFileSync(path.join(src(), 'a.css'), `${a}\n`);
  writeFileSync(path.join(src(), 'a.tsx'), 'export {};\n');

  const css = styles();
  expect(css).toContain(`/* a.css */\n${a}\n\n/* nested/b.css */\n${b}\n`);
  expect(css).not.toContain('export');
});

it('CSS を持つ部品が無くても、styles.css を作る（exports の行き先が無くならない）', () => {
  expect(styles()).toMatch(/^\/\* 自動生成ファイル/);
});

it.each([
  ['レイヤーに入れ忘れた CSS', '.ds-a {\n  margin: 0;\n}'],
  ['@import で始まる CSS', "@import './b.css';\n@layer components {\n}"],
])('%s は build を止める', (_name, css) => {
  writeFileSync(path.join(src(), 'a.css'), css);
  expect(styles).toThrow('a.css');
});

it('先頭にコメントがあってもよい', () => {
  writeFileSync(path.join(src(), 'a.css'), '/* 説明 */\n@layer components {\n}\n');
  expect(styles()).toContain('/* 説明 */\n@layer components {');
});

it('テンプレートを、先頭に版を付けて dist/templates に写す', () => {
  const templates = path.join(root, 'templates');
  mkdirSync(templates);
  writeFileSync(path.join(templates, 'Page.tsx'), 'export {};\n');
  copyTemplates(templates, path.join(root, 'dist'), '1.2.3');
  expect(readFileSync(path.join(root, 'dist/templates/Page.tsx'), 'utf8')).toBe(
    '// @kumiko-ds/react 1.2.3 のテンプレート\nexport {};\n',
  );
});

it('重なりを扱う Radix の部品が、1 つの版にそろっている', () => {
  // 2 つの版に分かれると、Dialog の中のメニューで Esc を押したときに両方閉じる
  const lock = readFileSync(new URL('../../../pnpm-lock.yaml', import.meta.url), 'utf8');
  const versions = lock.match(/@radix-ui\/react-dismissable-layer@[\d.]+/g);
  expect(new Set(versions).size).toBe(1);
});
