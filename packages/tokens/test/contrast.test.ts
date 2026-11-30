import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { wcagContrast } from 'culori';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error build.mjs は型定義を持たない JS ファイル
import { build } from '../build.mjs';

interface Meta {
  name: string;
  layer: string;
  hex: string | null;
  on: string[];
  minContrast: number | null;
  value: string | number;
  ref: string | null;
  description: string;
}

let outDir: string;
let tokens: Map<string, Meta>;

beforeAll(async () => {
  outDir = await mkdtemp(path.join(tmpdir(), 'kumiko-contrast-'));
  await build(outDir);
  const meta = JSON.parse(await readFile(path.join(outDir, 'tokens.meta.json'), 'utf8')) as Meta[];
  tokens = new Map(meta.map((t) => [t.name, t]));
});

afterAll(async () => {
  await rm(outDir, { recursive: true, force: true });
});

/** 文字の既定の基準（WCAG 1.4.3 AA の通常の文字）。本文は各トークンの minContrast で 7:1（1.4.6 AAA） */
const TEXT_DEFAULT = 4.5;
/** 意味を伝えるアイコン・線・部品の境界の基準（WCAG 1.4.11） */
const NON_TEXT_MIN = 3;

const isTextToken = (t: Meta) =>
  t.layer === 'semantic' &&
  (/^color-text-/.test(t.name) || /^color-status-.+-text$/.test(t.name)) &&
  t.name !== 'color-text-disabled';

/** 非文字（アイコン・線・部品の境界・フォーカスの輪）として 3:1 を確かめるトークン */
const isNonTextToken = (t: Meta) =>
  t.layer === 'semantic' &&
  (t.name === 'color-action-focus-ring' ||
    t.name === 'color-border-control' ||
    /^color-status-.+-solid$/.test(t.name));

const failuresOf = (fgs: Meta[], fallback: number) => {
  const failures: string[] = [];
  for (const fg of fgs) {
    const min = fg.minContrast ?? fallback;
    for (const bgName of fg.on) {
      const bg = tokens.get(bgName);
      expect(bg, `${fg.name} の背景 ${bgName} が存在する`).toBeDefined();
      const ratio = wcagContrast(fg.hex!, bg!.hex!);
      if (ratio < min)
        failures.push(`${fg.name} on ${bgName}: ${ratio.toFixed(2)}:1（基準 ${min}:1）`);
    }
  }
  return failures;
};

describe('文字のトークンは、想定する背景の上で基準以上（本文 7:1・それ以外 4.5:1）', () => {
  it('文字のトークン（text-disabled 以外）はすべて想定する背景を持つ', () => {
    const textTokens = [...tokens.values()].filter(isTextToken);
    expect(textTokens.length).toBeGreaterThan(0);
    for (const t of textTokens) expect(t.on.length, t.name).toBeGreaterThan(0);
  });

  it('本文の文字（primary・secondary・strong）は 7:1', () => {
    for (const name of ['color-text-primary', 'color-text-secondary', 'color-text-strong']) {
      expect(tokens.get(name)!.minContrast, name).toBe(7);
    }
  });

  it('text-secondary は gray-600 で、surface-subtle の上には置かない', () => {
    const t = tokens.get('color-text-secondary')!;
    expect(t.ref).toBe('color-gray-600');
    expect(t.on).not.toContain('color-surface-subtle');
  });

  it('各組み合わせ', () => {
    expect(failuresOf([...tokens.values()].filter(isTextToken), TEXT_DEFAULT)).toEqual([]);
  });

  it('text-disabled は対象外で、無効・飾り専用と説明に書く', () => {
    const t = tokens.get('color-text-disabled')!;
    expect(t.on).toEqual([]);
    expect(t.description).toContain('WCAG 1.4.3');
  });
});

describe('非文字（アイコン・線・部品の境界・フォーカスの輪）は 3:1 以上（WCAG 1.4.11）', () => {
  it('対象のトークンは 3:1 と想定する背景を宣言している', () => {
    const targets = [...tokens.values()].filter(isNonTextToken);
    expect(targets.map((t) => t.name)).toContain('color-border-control');
    for (const t of targets) {
      expect(t.minContrast, t.name).toBe(NON_TEXT_MIN);
      expect(t.on.length, t.name).toBeGreaterThan(0);
    }
  });

  it('各組み合わせ', () => {
    expect(failuresOf([...tokens.values()].filter(isNonTextToken), NON_TEXT_MIN)).toEqual([]);
  });
});

describe('塗り（status の solid）の上の白い文字（WCAG 1.4.3）', () => {
  const solids = () => [...tokens.values()].filter((t) => /^color-status-.+-solid$/.test(t.name));
  const inverse = () => tokens.get('color-text-inverse')!;

  it('text-inverse の想定する背景はすべて存在する（比は「文字のトークン」の各組み合わせで確かめる）', () => {
    for (const bg of inverse().on) expect(tokens.has(bg), bg).toBe(true);
  });

  it('白い文字が 4.5:1 に届かない solid は、text-inverse の背景に入れず、説明に「載せない」と書く', () => {
    for (const solid of solids()) {
      const ratio = wcagContrast(inverse().hex!, solid.hex!);
      if (ratio >= TEXT_DEFAULT) continue;
      expect(inverse().on, `${solid.name}（白との比 ${ratio.toFixed(2)}:1）`).not.toContain(
        solid.name,
      );
      expect(solid.description, solid.name).toContain('白い文字');
      expect(solid.description, solid.name).toContain('載せない');
    }
  });

  it('solid の説明の「白い文字」の文に、比の実測値（3.65:1 など）を手で書かない（色を変えると古くなる。実測は Storybook が計算する）', () => {
    // 基準の値（4.5:1・3:1・7:1）は書いてよい。それ以外の「数字:1」は実測値とみなす
    const allowed = new Set(['4.5', '3', '7']);
    for (const t of solids()) {
      const sentence = /白い文字[^。]*。/.exec(t.description)?.[0] ?? '';
      expect(sentence, t.name).not.toBe('');
      const ratios = [...sentence.matchAll(/(\d+(?:\.\d+)?):1/g)].map((m) => m[1]!);
      expect(
        ratios.filter((r) => !allowed.has(r)),
        t.name,
      ).toEqual([]);
    }
  });

  it('白い文字を載せてよいと決めた solid（danger）は、text-inverse の背景に入っている', () => {
    expect(inverse().on).toContain('color-status-danger-solid');
  });
});

describe('文字・フォーカス・動き・押せる大きさ', () => {
  const px = (name: string) => Number.parseFloat(String(tokens.get(name)!.value));

  it('本文の行間は 1.5 以上（WCAG 1.4.8）', () => {
    expect(Number(tokens.get('line-height-body')!.value)).toBeGreaterThanOrEqual(1.5);
  });

  it('フォーカスの枠は 2px 以上（WCAG 2.4.13）', () => {
    expect(px('size-focus-ring-width')).toBeGreaterThanOrEqual(2);
  });

  it('押せる部品は既定 44px、下限 24px（WCAG 2.5.5・2.5.8）', () => {
    expect(px('size-target-default')).toBeGreaterThanOrEqual(44);
    expect(px('size-target-min')).toBeGreaterThanOrEqual(24);
  });

  it('動きの時間は prefers-reduced-motion: reduce のときほぼ 0（0.01ms）になる（WCAG 2.3.3）。0ms にしない（transitionend が発火するように）', async () => {
    const css = await readFile(path.join(outDir, 'tokens.css'), 'utf8');
    const block = /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    const durations = [...tokens.values()].filter(
      (t) => t.layer === 'semantic' && t.name.startsWith('motion-duration-'),
    );
    expect(durations.length).toBeGreaterThan(0);
    expect(block).not.toMatch(/: 0ms;/);
    for (const t of durations) expect(block, t.name).toContain(`--ds-${t.name}: 0.01ms;`);
  });
});
