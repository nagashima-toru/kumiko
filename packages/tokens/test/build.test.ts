import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { wcagContrast } from 'culori';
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

describe('dark テーマ（[data-theme="dark"]）', () => {
  const darkBlock = async () =>
    /\[data-theme="dark"\] \{([\s\S]*?)\n\}/.exec(await read('tokens.css'))?.[1] ?? '';
  const semantic = async () =>
    (
      JSON.parse(await read('tokens.meta.json')) as { name: string; layer: string; type: string }[]
    ).filter((t) => t.layer === 'semantic');
  const semanticColors = async () =>
    (await semantic()).filter((t) => t.type === 'color').map((t) => t.name);

  it('semantic を primitive の var() で上書きする', async () => {
    const block = await darkBlock();
    expect(block).toContain('--ds-color-surface-default: var(--ds-color-gray-900);');
    for (const [, value] of block.matchAll(/:\s*([^;]+);/g)) expect(value).toMatch(/^var\(--ds-/);
  });

  // 色を足したときに dark の値を決め忘れない。覆い（scrim）はどちらのテーマでも同じ値
  it('semantic の色はすべて上書きする（覆いを除く）', async () => {
    const block = await darkBlock();
    const missing = (await semanticColors()).filter(
      (name) => name !== 'color-overlay-scrim' && !block.includes(`--ds-${name}:`),
    );
    expect(missing).toEqual([]);
  });

  it('影は dark 用の濃い影（shadow-strong-*）に替える（暗い背景で見えるように）', async () => {
    const block = await darkBlock();
    for (const [i, name] of ['sm', 'md', 'lg', 'xl'].entries())
      expect(block).toContain(`--ds-shadow-${name}: var(--ds-shadow-strong-${i + 1});`);
  });

  it('dark の影は light と同じ形で、どの層も不透明度が light より高い', async () => {
    const css = await read('tokens.css');
    const valueOf = (name: string) => new RegExp(`--ds-${name}: ([^;]+);`).exec(css)?.[1] ?? '';
    // 「0 1px 3px 0 rgb(0 0 0 / 0.1), …」を、形（ずれ・ぼかし・広がり）と不透明度の組に分ける
    const layers = (value: string) =>
      value.split(/,(?![^(]*\))/).map((layer) => {
        const m = /^\s*(.+?)\s+rgb\(0 0 0 \/ ([\d.]+)\)\s*$/.exec(layer);
        expect(m, layer).not.toBeNull();
        return { shape: m![1], alpha: Number(m![2]) };
      });
    for (const i of [1, 2, 3, 4]) {
      const [light, dark] = [
        layers(valueOf(`shadow-level-${i}`)),
        layers(valueOf(`shadow-strong-${i}`)),
      ];
      expect(
        dark.map((l) => l.shape),
        `${i}`,
      ).toEqual(light.map((l) => l.shape));
      for (const [j, l] of light.entries()) expect(dark[j]!.alpha, `${i}`).toBeGreaterThan(l.alpha);
    }
  });

  it('semantic に無い名前を作らない（dark.json の書き間違いで、light に無いトークンが増えない）', async () => {
    const names = new Set((await semantic()).map((t) => t.name));
    const extra = [...(await darkBlock()).matchAll(/^\s*--ds-([^:]+):/gm)]
      .map((m) => m[1]!)
      .filter((name) => !names.has(name));
    expect(extra).toEqual([]);
  });
});

describe('theme.css', () => {
  it('Tailwind v4 の @theme で semantic の CSS 変数を登録する', async () => {
    const css = await read('theme.css');
    expect(css).toContain('@theme inline {');
    expect(css).toContain('--color-action-primary-hover: var(--ds-color-action-primary-hover);');
    expect(css).toContain('--spacing-inset-md: var(--ds-space-inset-md);');
  });

  it('Tailwind 標準の色は消さない（置き換えの途中でも取り込める）', async () => {
    const css = await read('theme.css');
    expect(css).not.toContain('--color-*: initial');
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

describe('theme-strict.css', () => {
  it('先頭で Tailwind 標準の色を消し、そのあとに theme.css と同じ登録を持つ', async () => {
    const [strict, theme] = await Promise.all([read('theme-strict.css'), read('theme.css')]);
    expect(strict).toMatch(/@theme inline \{\n {2}--color-\*: initial;\n/);
    expect(strict.replace('  --color-*: initial;\n', '')).toBe(theme);
  });
});

describe('base.css', () => {
  it('境界線の既定色・文字色・背景・フォーカスの隙間の色を semantic で決める', async () => {
    const css = await read('base.css');
    expect(css).toContain('@layer base {');
    expect(css).toContain('border-color: var(--ds-color-border-default);');
    expect(css).toContain('color: var(--ds-color-text-primary);');
    expect(css).toContain('background-color: var(--ds-color-surface-canvas);');
    expect(css).toContain('--tw-ring-offset-color: var(--ds-color-surface-default);');
  });

  it('primitive を参照しない', async () => {
    expect(await read('base.css')).not.toMatch(/--ds-color-(gray|blue|white|black)/);
  });

  it('フォームの部品・スクロールバーの明暗（color-scheme）をテーマに合わせる', async () => {
    const css = await read('base.css');
    expect(css).toMatch(/:root \{\s*color-scheme: light;\s*\}/);
    expect(css).toMatch(/\[data-theme='dark'\] \{\s*color-scheme: dark;\s*\}/);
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

  it('primitive の値は含めない（名前の一覧だけを出す）', async () => {
    const ts = await read('tokens.ts');
    const values = ts.slice(0, ts.indexOf('export const primitiveNames'));
    expect(values).not.toContain('"color-blue-');
    expect(values).not.toContain('"space-step-');
  });

  it('lint 向けに primitive と semantic の名前の一覧を出す', async () => {
    const { primitiveNames, semanticNames, tokens } = (await import(
      path.join(outDir, 'tokens.ts')
    )) as {
      primitiveNames: readonly string[];
      semanticNames: readonly string[];
      tokens: Record<string, unknown>;
    };
    expect(primitiveNames).toContain('color-blue-600');
    expect(primitiveNames).toContain('space-step-4');
    expect(primitiveNames).not.toContain('color-text-primary');
    expect([...semanticNames].sort()).toEqual(Object.keys(tokens).sort());
    expect(semanticNames.filter((name) => primitiveNames.includes(name))).toEqual([]);
  });

  it('グラフ・画像の書き出し向けに hex や px の値を持つ', async () => {
    const ts = await read('tokens.ts');
    expect(ts).toContain('"color-status-danger-text": "#c10007"');
    expect(ts).toContain('"color-overlay-scrim": "#00000080"');
    expect(ts).toContain('"space-0-5": "2px"');
    expect(ts).toContain('"space-inset-md": "16px"');
    expect(ts).toContain('"space-5": "20px"');
    expect(ts).toContain('"font-size-sm": "0.875rem"');
    expect(ts).toContain('"breakpoint-md": "768px"');
  });

  it('ダイアログの幅を tokens.css と tokens.ts に出し、theme.css には登録しない（max-w-* で足りる）', async () => {
    const [css, ts, theme] = await Promise.all(
      ['tokens.css', 'tokens.ts', 'theme.css'].map((name) => read(name)),
    );
    for (const [size, primitive, value] of [
      ['sm', 'size-384', '24rem'],
      ['md', 'size-448', '28rem'],
      ['lg', 'size-896', '56rem'],
    ] as const) {
      expect(css).toContain(`--ds-${primitive}: ${value};`);
      expect(css).toContain(`--ds-size-dialog-${size}: var(--ds-${primitive});`);
      expect(ts).toContain(`"size-dialog-${size}": "${value}"`);
    }
    expect(theme).not.toContain('size-dialog');
  });

  it('重なりの順は、手前に出す面（overlay）が貼り付ける要素（sticky）より大きく、Tailwind に登録する', async () => {
    const css = await read('tokens.css');
    const theme = await read('theme.css');
    const { tokens } = (await import(path.join(outDir, 'tokens.ts'))) as {
      tokens: Record<string, number>;
    };
    expect(tokens['z-index-overlay']).toBeGreaterThan(tokens['z-index-sticky']!);
    for (const name of ['sticky', 'overlay']) {
      expect(css).toMatch(new RegExp(`--ds-z-index-${name}: var\\(--ds-z-index-\\d+\\);`));
      expect(theme).toContain(`--z-index-${name}: var(--ds-z-index-${name});`);
    }
  });

  it('dark で変わる値（darkTokens）と、テーマを指定して値を得る関数（tokenValue）を出す', async () => {
    const { tokens, darkTokens, tokenValue } = (await import(path.join(outDir, 'tokens.ts'))) as {
      tokens: Record<string, string>;
      darkTokens: Record<string, string>;
      tokenValue: (name: string, theme?: 'light' | 'dark') => string;
    };
    expect(darkTokens['color-surface-default']).toBe('#101828');
    expect(darkTokens['color-overlay-scrim']).toBeUndefined();
    expect(tokenValue('color-surface-default')).toBe(tokens['color-surface-default']);
    expect(tokenValue('color-surface-default', 'dark')).toBe('#101828');
    // dark で変わらない値は light と同じ
    expect(tokenValue('color-overlay-scrim', 'dark')).toBe(tokens['color-overlay-scrim']);
    expect(tokenValue('space-inset-md', 'dark')).toBe('16px');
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

describe('contrastRatio（tokens.ts）', () => {
  it('WCAG のコントラスト比を返す（culori と同じ値）', async () => {
    const { contrastRatio } = (await import(path.join(outDir, 'tokens.ts'))) as {
      contrastRatio: (a: string, b: string) => number;
    };
    expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
    for (const [a, b] of [
      ['#c10007', '#fef2f2'],
      ['#6a7282', '#f9fafb'],
      ['#2b7fff', '#ffffff'],
    ] as const) {
      expect(contrastRatio(a, b)).toBeCloseTo(wcagContrast(a, b), 5);
      expect(contrastRatio(b, a)).toBeCloseTo(contrastRatio(a, b), 10);
    }
    expect(() => contrastRatio('red', '#fff')).toThrow('hex の色ではありません');
    expect(() => contrastRatio('#00000080', '#fff')).toThrow('透明度つきの色は測れません');
  });
});

describe('アプリ独自の色の名前（--color-app-*）', () => {
  it('kumiko は app- で始まる名前を使わない', async () => {
    const meta = JSON.parse(await read('tokens.meta.json')) as { name: string }[];
    expect(meta.map((t) => t.name).filter((n) => /^color-app-/.test(n))).toEqual([]);
  });
});

describe('説明は特定のアプリに依らない', () => {
  it('semantic の説明に、アプリでの使用回数や「アプリの〜に対応」を書かない', async () => {
    const meta = JSON.parse(await read('tokens.meta.json')) as {
      name: string;
      layer: string;
      description: string;
    }[];
    const found = meta
      .filter((t) => t.layer === 'semantic')
      .filter((t) =>
        /\d+ 回|アプリの .+ に対応|アプリでは未使用|から変更した|から変えた/.test(t.description),
      )
      .map((t) => t.name);
    expect(found).toEqual([]);
  });
});
