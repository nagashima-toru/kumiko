// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { buildStyles } from '../build.mjs';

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
