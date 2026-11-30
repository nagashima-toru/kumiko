import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  differenceEuclidean,
  filterDeficiencyDeuter,
  filterDeficiencyProt,
  oklch,
  parse,
  wcagContrast,
} from 'culori';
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
    /^color-status-.+-solid$/.test(t.name) ||
    /^color-data-categorical-/.test(t.name));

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

describe('説明の数字', () => {
  // 実測の比は色を変えると古くなる。説明には基準の値（7:1・4.5:1・3:1）だけを書き、実測は Storybook が計算して表示する
  const ALLOWED_RATIOS = new Set(['7', '4.5', '3']);

  it('どのトークンの説明にも、基準の値以外のコントラスト比（6.87:1 など）を書かない', () => {
    const found = [...tokens.values()].flatMap((t) =>
      [...(t.description ?? '').matchAll(/(\d+(?:\.\d+)?):1/g)]
        .map((m) => m[1]!)
        .filter((r) => !ALLOWED_RATIOS.has(r))
        .map((r) => `${t.name}: ${r}:1`),
    );
    expect(found).toEqual([]);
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

describe('グラフの色（color-data-*）', () => {
  // 色の差は OKLab のユークリッド距離 ×100。色覚の違いは Machado ら（2009）のシミュレーション（強さ 1.0）
  const distance = differenceEuclidean('oklab');
  const protan = filterDeficiencyProt(1);
  const deutan = filterDeficiencyDeuter(1);
  /** 隣り合う系列の見分けやすさの基準（色覚の違いのシミュレーション後・そのまま） */
  const CVD_MIN = 8;
  const NORMAL_MIN = 15;
  const hexOf = (name: string) => tokens.get(name)!.hex!;
  const group = (prefix: string) =>
    [...tokens.values()].filter((t) => t.layer === 'semantic' && t.name.startsWith(prefix));
  const separation = (hexA: string, hexB: string) => {
    const [a, b] = [parse(hexA)!, parse(hexB)!];
    return {
      cvd: Math.min(distance(protan(a), protan(b)), distance(deutan(a), deutan(b))) * 100,
      normal: distance(a, b) * 100,
    };
  };

  it('分類の色は 8 色で、名前は 1〜8 の順', () => {
    expect(group('color-data-categorical-').map((t) => t.name)).toEqual(
      Array.from({ length: 8 }, (_, i) => `color-data-categorical-${i + 1}`),
    );
  });

  it('分類の色は、隣り合う番号どうしが色覚の違いがあっても見分けられる', () => {
    const names = group('color-data-categorical-').map((t) => t.name);
    const failures = names.slice(1).flatMap((name, i) => {
      const { cvd, normal } = separation(hexOf(names[i]!), hexOf(name));
      return cvd >= CVD_MIN && normal >= NORMAL_MIN
        ? []
        : [`${names[i]} と ${name}: 色覚 ${cvd.toFixed(1)}・通常 ${normal.toFixed(1)}`];
    });
    expect(failures).toEqual([]);
  });

  it('分類の色の 1〜3 番は、どの 2 色も見分けられる（散布図など、どれも隣り合いうるグラフ用）', () => {
    const names = [1, 2, 3].map((i) => `color-data-categorical-${i}`);
    for (const [a, b] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ] as const) {
      const { cvd, normal } = separation(hexOf(names[a]!), hexOf(names[b]!));
      expect(cvd, `${names[a]} と ${names[b]}`).toBeGreaterThanOrEqual(CVD_MIN);
      expect(normal, `${names[a]} と ${names[b]}`).toBeGreaterThanOrEqual(NORMAL_MIN);
    }
  });

  it('分類の色は、状態の塗り（status の solid）と同じ色を使わない', () => {
    const solids = new Set(
      group('color-status-')
        .filter((t) => t.name.endsWith('-solid'))
        .map((t) => t.ref),
    );
    for (const t of group('color-data-categorical-')) expect(solids.has(t.ref), t.name).toBe(false);
  });

  it('量の段階は 1 色で、番号が大きいほど暗い', () => {
    const steps = group('color-data-sequential-');
    expect(steps.length).toBe(5);
    const lightness = steps.map((t) => oklch(t.hex!)!.l);
    for (let i = 1; i < lightness.length; i++) {
      expect(lightness[i]!, steps[i]!.name).toBeLessThan(lightness[i - 1]! - 0.06);
    }
    expect(new Set(steps.map((t) => t.ref!.replace(/-\d+$/, ''))).size).toBe(1);
  });

  it('差の段階は、両側が同じ数で、同じ番号どうしの明るさがそろい、真ん中は色相を持たない', () => {
    const l = (k: string) => oklch(hexOf(`color-data-diverging-${k}`))!.l;
    for (const k of ['1', '2'])
      expect(Math.abs(l(`low-${k}`) - l(`high-${k}`)), k).toBeLessThan(0.03);
    expect(l('low-2')).toBeLessThan(l('low-1'));
    expect(l('high-2')).toBeLessThan(l('high-1'));
    expect(oklch(hexOf('color-data-diverging-mid'))!.c).toBeLessThan(0.02);
  });
});
