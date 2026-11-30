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
    expect(css).toContain('--ds-color-blue-600: oklch(54.6% 0.245 262.881);');
  });

  it('色は Tailwind v4 と同じ oklch のまま持ち、hex に丸めない', async () => {
    const css = await read('tokens.css');
    const colors = [...css.matchAll(/^\s*--ds-color-[a-z]+-\d+:\s*([^;]+);/gm)].map((m) => m[1]);
    expect(colors.length).toBeGreaterThan(0);
    for (const value of colors) expect(value).toMatch(/^oklch\(/);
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
    expect(css).not.toMatch(/--ds-space-step/);
    expect(css).not.toMatch(/--ds-(font-size|radius|shadow|breakpoint)-\d+\)/);
    expect(css).not.toContain('--ds-shadow-level');
  });

  it('文字・角丸・影を Tailwind の名前で登録する', async () => {
    const css = await read('theme.css');
    expect(css).toContain('--text-xs: var(--ds-font-size-xs);');
    expect(css).toContain('--text-xs--line-height: var(--ds-line-height-xs);');
    expect(css).toContain('--font-weight-medium: var(--ds-font-weight-medium);');
    expect(css).toContain('--font-sans: var(--ds-font-family-sans);');
    expect(css).toContain('--radius-lg: var(--ds-radius-lg);');
    expect(css).toContain('--shadow-md: var(--ds-shadow-md);');
  });

  it('動きの時間を duration-fast などで使えるように Tailwind の名前で登録する', async () => {
    const css = await read('theme.css');
    for (const size of ['fast', 'normal', 'slow']) {
      expect(css).toContain(`--transition-duration-${size}: var(--ds-motion-duration-${size});`);
    }
    expect(css).not.toMatch(/--transition-duration-\d/);
  });

  it('長さを指定しない transition の既定の長さを fast にする（動きを減らす設定で 150ms が残らない）', async () => {
    const css = await read('theme.css');
    expect(css).toContain('--default-transition-duration: var(--ds-motion-duration-fast);');
    // theme.css は inline なので、実際の値は tokens.css の reduce で 0.01ms になる変数を指す
    const tokensCss = await read('tokens.css');
    expect(tokensCss).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*--ds-motion-duration-fast: 0\.01ms;/,
    );
  });

  it('画面幅は登録しない（メディアクエリの中で var() は使えない）', async () => {
    const css = await read('theme.css');
    expect(css).not.toContain('--breakpoint');
  });

  it('数字の余白の段階は登録しない（Tailwind の p-4 などがそのまま使える）', async () => {
    const css = await read('theme.css');
    expect(css).not.toMatch(/--spacing-\d/);
  });
});

describe('tokens.ts', () => {
  it('semantic の定数と型を出力する', async () => {
    const ts = await read('tokens.ts');
    expect(ts).toContain('export const tokens = {');
    expect(ts).toContain('"color-action-primary-hover": "#1447e6"');
    expect(ts).toContain('export type TokenName = keyof typeof tokens;');
    expect(ts).toContain('export function cssVar(');
  });

  it('primitive は含めない', async () => {
    const ts = await read('tokens.ts');
    expect(ts).not.toContain('"color-blue-');
    expect(ts).not.toContain('"space-step-');
  });

  it('グラフ・画像の書き出し向けに hex や px の値を持つ', async () => {
    const ts = await read('tokens.ts');
    expect(ts).toContain('"color-status-danger-text": "#c10007"');
    expect(ts).toContain('"space-0-5": "2px"');
    expect(ts).toContain('"space-5": "20px"');
    expect(ts).toContain('"font-size-sm": "0.875rem"');
    expect(ts).toContain('"breakpoint-md": "768px"');
  });
});

describe('tokens.meta.json（Storybook 用）', () => {
  type Meta = {
    name: string;
    layer: string;
    value: unknown;
    description: string;
    ref: string | null;
  };

  it('semantic はすべて primitive を参照し、説明を持つ', async () => {
    const meta = JSON.parse(await read('tokens.meta.json')) as Meta[];
    const semantic = meta.filter((t) => t.layer === 'semantic');
    expect(semantic.length).toBeGreaterThan(0);
    const primitiveNames = new Set(meta.filter((t) => t.layer === 'primitive').map((t) => t.name));
    for (const t of semantic) {
      expect(t.ref, t.name).not.toBeNull();
      expect(primitiveNames.has(t.ref as string), `${t.name} → ${t.ref}`).toBe(true);
      expect(t.description, t.name).not.toBe('');
    }
  });
});
