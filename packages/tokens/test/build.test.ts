import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error build.mjs は型定義を持たない JS ファイル
import { build } from '../build.mjs';

let outDir: string;
const read = (name: string) => readFile(path.join(outDir, name), 'utf8');

beforeAll(async () => {
  outDir = await mkdtemp(path.join(tmpdir(), 'kumiko-tokens-'));
  await build(outDir);
});

afterAll(async () => {
  await rm(outDir, { recursive: true, force: true });
});

describe('tokens.css', () => {
  it('CSS 変数を --ds- 付きで :root に出力する', async () => {
    const css = await read('tokens.css');
    expect(css).toContain(':root {');
    expect(css).toContain('--ds-color-blue-600: #2563eb;');
  });

  it('semantic は primitive を var() で参照する', async () => {
    const css = await read('tokens.css');
    expect(css).toContain('--ds-color-action-primary-hover: var(--ds-color-blue-700);');
  });

  it('命名は {カテゴリ}-{対象}-{状態} の kebab-case', async () => {
    const css = await read('tokens.css');
    const names = [...css.matchAll(/^\s*(--[^:]+):/gm)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name).toMatch(/^--ds-[a-z0-9]+(-[a-z0-9]+)+$/);
  });
});

describe('theme.css', () => {
  it('Tailwind v4 の @theme で semantic の CSS 変数を登録する', async () => {
    const css = await read('theme.css');
    expect(css).toContain('@theme inline {');
    expect(css).toContain('--color-action-primary-hover: var(--ds-color-action-primary-hover);');
    expect(css).toContain('--spacing-inset-md: var(--ds-space-inset-md);');
  });

  it('Tailwind 標準の色を消す', async () => {
    const css = await read('theme.css');
    expect(css).toContain('--color-*: initial;');
  });

  it('primitive は登録しない', async () => {
    const css = await read('theme.css');
    expect(css).not.toMatch(/--ds-color-(blue|gray|white|black)/);
    expect(css).not.toMatch(/--ds-space-\d/);
  });
});

describe('tokens.ts', () => {
  it('semantic の定数と型を出力する', async () => {
    const ts = await read('tokens.ts');
    expect(ts).toContain('export const tokens = {');
    expect(ts).toContain('"color-action-primary-hover": "#1d4ed8"');
    expect(ts).toContain('export type TokenName = keyof typeof tokens;');
    expect(ts).toContain('export function cssVar(');
  });

  it('primitive は含めない', async () => {
    const ts = await read('tokens.ts');
    expect(ts).not.toContain('"color-blue-');
    expect(ts).not.toContain('"space-1"');
  });
});
