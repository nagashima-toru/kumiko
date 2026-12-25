import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { converter, displayable, oklch, parse, toGamut, wcagContrast } from 'culori';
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

interface ThemeValue {
  value: string | number;
  hex: string | null;
  ref: string | null;
}

type Theme = 'light' | 'dark';
const THEMES: Theme[] = ['light', 'dark'];

let outDir: string;
/** いま確かめているテーマのトークン（色のテストはテーマごとに入れ替える。それ以外は light） */
let tokens: Map<string, Meta>;
let themes: Record<Theme, Map<string, Meta>>;

beforeAll(async () => {
  outDir = await mkdtemp(path.join(tmpdir(), 'kumiko-contrast-'));
  await build(outDir);
  const meta = JSON.parse(
    await readFile(path.join(outDir, 'tokens.meta.json'), 'utf8'),
  ) as (Meta & {
    dark: ThemeValue | null;
  })[];
  // dark は light を土台に、上書きされた値（dark）だけを差し替える
  themes = {
    light: new Map(meta.map((t) => [t.name, t])),
    dark: new Map(meta.map((t) => [t.name, t.dark ? { ...t, ...t.dark } : t])),
  };
  tokens = themes.light;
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
    /^color-data-categorical-/.test(t.name) ||
    /^color-data-sequential-[345]$/.test(t.name));

/** 2 つのトークンのコントラスト比。既定は tokens.ts と同じ「sRGB に丸めた hex」で測る */
type RatioOf = (fg: Meta, bg: Meta) => number;
const hexRatio: RatioOf = (fg, bg) => wcagContrast(fg.hex!, bg.hex!);

const failuresOf = (fgs: Meta[], fallback: number, ratioOf: RatioOf = hexRatio) => {
  const failures: string[] = [];
  for (const fg of fgs) {
    const min = fg.minContrast ?? fallback;
    for (const bgName of fg.on) {
      const bg = tokens.get(bgName);
      expect(bg, `${fg.name} の背景 ${bgName} が存在する`).toBeDefined();
      const ratio = ratioOf(fg, bg!);
      if (ratio < min)
        failures.push(`${fg.name} on ${bgName}: ${ratio.toFixed(2)}:1（基準 ${min}:1）`);
    }
  }
  return failures;
};

/** 選んだ行（action-selected-bg）の上の、チェックボックスの塗り。文字の色でもあるので on には書けず、ここで 3:1 を見る */
const selectedMark = (): Meta => ({
  ...tokens.get('color-action-primary-default')!,
  on: ['color-action-selected-bg'],
  minContrast: NON_TEXT_MIN,
});

// 色のテストは light と dark の両方で回す（dark は themes/dark.json で上書きした値）
describe.each(THEMES)('%s テーマ', (theme) => {
  beforeAll(() => {
    tokens = themes[theme];
  });
  afterAll(() => {
    tokens = themes.light;
  });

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

    it('文字の階層: surface-default との比は primary > strong > secondary > muted の順', () => {
      const bg = tokens.get('color-surface-default')!.hex!;
      const ratios = ['primary', 'strong', 'secondary', 'muted'].map((k) =>
        wcagContrast(tokens.get(`color-text-${k}`)!.hex!, bg),
      );
      for (let i = 1; i < ratios.length; i++) expect(ratios[i]!).toBeLessThan(ratios[i - 1]!);
    });

    it('背景の 3 色（canvas・default・subtle）は別の値で、dark では手前ほど明るい', () => {
      const l = (k: string) => oklch(tokens.get(`color-surface-${k}`)!.hex!)!.l;
      expect(new Set(['canvas', 'default', 'subtle'].map(l)).size).toBe(3);
      if (theme === 'dark') {
        expect(l('canvas')).toBeLessThan(l('default'));
        expect(l('default')).toBeLessThan(l('subtle'));
      }
    });

    it('text-secondary は（light で）gray-600 で、surface-subtle の上には置かない', () => {
      const t = tokens.get('color-text-secondary')!;
      if (theme === 'light') expect(t.ref).toBe('color-gray-600');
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

  describe('想定する背景を書いたトークンは、すべて基準以上', () => {
    // on を書いたのに、文字・非文字のどちらの対象にも入らず確かめられないトークンを残さない
    it('on を持つトークンは（層を問わず）、その背景の上で minContrast（無ければ 4.5:1）以上', () => {
      const withBackground = [...tokens.values()].filter((t) => t.on.length > 0);
      expect(withBackground.length).toBeGreaterThan(0);
      expect(failuresOf(withBackground, TEXT_DEFAULT)).toEqual([]);
    });
  });

  // 上のテストは tokens.ts と同じ「sRGB に丸めた hex」で測る。tokens.css の色は oklch のままなので、
  // 広い色域の画面（Display P3 など）では sRGB の外の色が丸められずに出て、輝度がわずかに変わる。
  // 画面の出し方は 3 通り考えられるので、どれでも基準を割らないことを確かめる。
  // sRGB と Display P3 は白点（D65）も転送関数も同じなので、XYZ の Y がそのまま WCAG の相対輝度になる。
  // 3 通りに差が出るのは、P3 の外の色が入ったとき（いまのトークンはすべて P3 の内側）。

  describe('広い色域の画面でも、想定する背景の上で基準以上', () => {
    const toXyz = converter('xyz65');
    const toP3 = converter('p3');
    const mapToP3 = toGamut('p3', 'oklch');
    const luminanceBy: Record<string, (value: string) => number> = {
      // CSS Color 4 の方法（明るさを保って彩度を下げる）で Display P3 の色域に収める
      'P3（色域に写す）': (v) => toXyz(mapToP3(v)).y,
      // Display P3 の各チャンネルを 0〜1 で切る。いまのブラウザは画面の色域の外をこう出すので、実機に最も近い
      'P3（切り捨て）': (v) => {
        const c = toP3(v)!;
        for (const k of ['r', 'g', 'b'] as const) c[k] = Math.min(1, Math.max(0, c[k]));
        return toXyz(c).y;
      },
      // 色域で丸めない（oklch の値そのものの輝度）。P3 より広い画面（Rec.2020 など）の目安
      'oklch のまま': (v) => toXyz(v)!.y,
    };
    const withBackground = () => [
      ...[...tokens.values()].filter((t) => t.on.length > 0),
      selectedMark(),
    ];

    for (const [label, luminance] of Object.entries(luminanceBy)) {
      it(label, () => {
        const ratioOf: RatioOf = (fg, bg) => {
          const [a, b] = [luminance(String(fg.value)), luminance(String(bg.value))];
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        };
        expect(failuresOf(withBackground(), TEXT_DEFAULT, ratioOf)).toEqual([]);
      });
    }

    it('色の値そのもの（参照ではない）を測り、sRGB の外の色を含む', () => {
      const values = new Set<string>();
      for (const t of withBackground()) {
        for (const name of [t.name, ...t.on]) values.add(String(tokens.get(name)!.value));
      }
      for (const value of values) expect(parse(value), value).toBeDefined();
      // sRGB の外の色が無いと、上のテストは sRGB のテストと同じ値を測るだけになる
      expect([...values].filter((v) => !displayable(v)).length).toBeGreaterThan(0);
    });
  });

  describe('操作の色（action）', () => {
    it('主操作と危険な操作は、default・hover・active を持ち、どれも反転の文字（text-inverse）を載せられる', () => {
      const inverse = tokens.get('color-text-inverse')!;
      for (const kind of ['primary', 'danger']) {
        for (const state of ['default', 'hover', 'active']) {
          const name = `color-action-${kind}-${state}`;
          expect(tokens.has(name), name).toBe(true);
          expect(inverse.on, name).toContain(name);
        }
      }
    });

    // light では暗く、dark では明るくなる。どちらも surface-default から離れていく
    it('hover は default より、押している間（active）は hover より、背景（surface-default）から離れる', () => {
      const surface = oklch(tokens.get('color-surface-default')!.hex!)!.l;
      for (const kind of ['primary', 'danger']) {
        const d = (state: string) =>
          Math.abs(oklch(tokens.get(`color-action-${kind}-${state}`)!.hex!)!.l - surface);
        expect(d('hover'), kind).toBeGreaterThan(d('default'));
        expect(d('active'), kind).toBeGreaterThan(d('hover'));
      }
    });
  });

  describe('状態の色（status）', () => {
    it('どの状態も solid を持つ（info は塗りを使わないので除く）', () => {
      for (const status of ['success', 'caution', 'warning', 'danger']) {
        expect(tokens.has(`color-status-${status}-solid`), status).toBe(true);
      }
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
      const targets = [...tokens.values()].filter(isNonTextToken);
      expect(failuresOf([...targets, selectedMark()], NON_TEXT_MIN)).toEqual([]);
    });
  });

  describe('塗り（status の solid）の上の反転の文字（text-inverse。WCAG 1.4.3）', () => {
    const solids = () => [...tokens.values()].filter((t) => /^color-status-.+-solid$/.test(t.name));
    const inverse = () => tokens.get('color-text-inverse')!;

    it('text-inverse の想定する背景はすべて存在する（比は「文字のトークン」の各組み合わせで確かめる）', () => {
      for (const bg of inverse().on) expect(tokens.has(bg), bg).toBe(true);
    });

    it('反転の文字が 4.5:1 に届かない solid は、text-inverse の背景に入れず、説明に「載せない」と書く', () => {
      for (const solid of solids()) {
        const ratio = wcagContrast(inverse().hex!, solid.hex!);
        if (ratio >= TEXT_DEFAULT) continue;
        expect(
          inverse().on,
          `${solid.name}（反転の文字との比 ${ratio.toFixed(2)}:1）`,
        ).not.toContain(solid.name);
        expect(solid.description, solid.name).toContain('反転の文字（text-inverse）');
        expect(solid.description, solid.name).toContain('載せない');
      }
    });

    it('反転の文字を載せてよいと決めた solid（danger）は、text-inverse の背景に入っている', () => {
      expect(inverse().on).toContain('color-status-danger-solid');
    });
  });

  describe('グラフの色（color-data-*）', () => {
    // 色の差は OKLab のユークリッド距離 ×100。色覚の違いは Machado・Oliveira・Fernandes（2009）の
    // 強さ 1.0 の変換を線形 RGB にかけて作る（基準の 8・15 はこの変換に合わせた値）
    const MACHADO = {
      protan: [
        [0.152286, 1.052583, -0.204868],
        [0.114503, 0.786281, 0.099216],
        [-0.003882, -0.048116, 1.051998],
      ],
      deutan: [
        [0.367322, 0.860646, -0.227968],
        [0.280085, 0.672501, 0.047413],
        [-0.01182, 0.04294, 0.968881],
      ],
      tritan: [
        [1.255528, -0.076749, -0.178779],
        [-0.078411, 0.930809, 0.147602],
        [0.004733, 0.691367, 0.3039],
      ],
    } as const;
    type Kind = keyof typeof MACHADO;
    const toLrgb = converter('lrgb');
    const toOklab = converter('oklab');
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const labOf = (hex: string, kind?: Kind) => {
      const { r, g, b } = toLrgb(hex)!;
      const rgb = kind ? MACHADO[kind].map(([x, y, z]) => clamp(x * r + y * g + z * b)) : [r, g, b];
      const lab = toOklab({ mode: 'lrgb', r: rgb[0]!, g: rgb[1]!, b: rgb[2]! });
      return [lab.l, lab.a, lab.b];
    };
    const deltaE = (a: string, b: string, kind?: Kind) => {
      const [x, y] = [labOf(a, kind), labOf(b, kind)];
      return 100 * Math.hypot(x[0]! - y[0]!, x[1]! - y[1]!, x[2]! - y[2]!);
    };
    /** 見分けやすさの基準: 色覚の違い（P 型・D 型・T 型）のシミュレーション後と、そのままの見え方 */
    const CVD_MIN = 8;
    const NORMAL_MIN = 15;
    /** すべての組（隣り合わない番号どうしを含む）の、通常の見え方での下限 */
    const ALL_PAIRS_NORMAL_MIN = 10;
    const hexOf = (name: string) => tokens.get(name)!.hex!;
    const group = (prefix: string) =>
      [...tokens.values()].filter((t) => t.layer === 'semantic' && t.name.startsWith(prefix));
    const separationFailures = (a: string, b: string) => {
      const cvd = Math.min(
        ...(['protan', 'deutan', 'tritan'] as const).map((k) => deltaE(hexOf(a), hexOf(b), k)),
      );
      const normal = deltaE(hexOf(a), hexOf(b));
      return cvd >= CVD_MIN && normal >= NORMAL_MIN
        ? []
        : [`${a} と ${b}: 色覚 ${cvd.toFixed(1)}・通常 ${normal.toFixed(1)}`];
    };
    const categorical = () => group('color-data-categorical-').map((t) => t.name);
    /** surface-default との明るさ（oklch の L）の差 */
    const distanceFromSurface = (hex: string) =>
      Math.abs(oklch(hex)!.l - oklch(hexOf('color-surface-default'))!.l);

    it('分類の色は 8 色で、名前は 1〜8 の順', () => {
      expect(categorical()).toEqual(
        Array.from({ length: 8 }, (_, i) => `color-data-categorical-${i + 1}`),
      );
    });

    it('分類の色は、隣り合う番号どうしが色覚の違い（P 型・D 型・T 型）があっても見分けられる', () => {
      const names = categorical();
      expect(names.slice(1).flatMap((name, i) => separationFailures(names[i]!, name))).toEqual([]);
    });

    it('分類の色の 1〜3 番は、どの 2 色も見分けられる（散布図など、どれも隣り合いうるグラフ用）', () => {
      const [a, b, c] = categorical() as [string, string, string];
      expect([
        ...separationFailures(a, b),
        ...separationFailures(a, c),
        ...separationFailures(b, c),
      ]).toEqual([]);
    });

    // 隣り合わない番号どうしも、絞り込みで系列が抜けると並ぶことがある。通常の見え方でははっきり違う色にする
    it('分類の色は、どの 2 色も通常の見え方で違う（OKLab の距離 ×100 で 10 以上）', () => {
      const names = categorical();
      const close = names.flatMap((a, i) =>
        names.slice(i + 1).flatMap((b) => {
          const d = deltaE(hexOf(a), hexOf(b));
          return d >= ALL_PAIRS_NORMAL_MIN ? [] : [`${a} と ${b}: ${d.toFixed(1)}`];
        }),
      );
      expect(close).toEqual([]);
    });

    it('分類の色は、状態の塗り（status の solid）と同じ primitive を使わず、状態の系列と混ぜないと説明に書く', () => {
      const solids = new Set(
        group('color-status-')
          .filter((t) => t.name.endsWith('-solid'))
          .map((t) => t.ref),
      );
      for (const t of group('color-data-categorical-')) {
        expect(solids.has(t.ref), t.name).toBe(false);
        expect(t.description, t.name).toContain('1 つのグラフで混ぜない');
      }
    });

    it('分類の色は surface-subtle を想定する背景に入れず、説明で置かないと書く', () => {
      for (const t of group('color-data-categorical-')) {
        expect(t.on, t.name).not.toContain('color-surface-subtle');
        expect(t.description, t.name).toContain('surface-subtle の上には置かない');
      }
    });

    it('量の段階は 1 色で、番号が大きいほど背景から離れる（light では暗く、dark では明るく）。3〜5 番は 3:1 の対象', () => {
      const steps = group('color-data-sequential-');
      expect(steps.length).toBe(5);
      for (const t of steps) expect(t.ref, t.name).not.toBeNull();
      const distance = steps.map((t) => distanceFromSurface(t.hex!));
      for (let i = 1; i < distance.length; i++) {
        expect(distance[i]!, steps[i]!.name).toBeGreaterThan(distance[i - 1]! + 0.06);
      }
      expect(new Set(steps.map((t) => t.ref!.replace(/-\d+$/, ''))).size).toBe(1);
      expect(steps.filter((t) => t.minContrast === 3).map((t) => t.name)).toEqual(
        [3, 4, 5].map((i) => `color-data-sequential-${i}`),
      );
    });

    it('差の段階は、両側が同じ数で、同じ番号どうしの明るさがそろい、真ん中は色相を持たない', () => {
      const keys = group('color-data-diverging-').map((t) =>
        t.name.replace('color-data-diverging-', ''),
      );
      const low = keys
        .filter((k) => k.startsWith('low-'))
        .map((k) => k.slice(4))
        .sort();
      const high = keys
        .filter((k) => k.startsWith('high-'))
        .map((k) => k.slice(5))
        .sort();
      expect(low.length).toBeGreaterThan(0);
      expect(high).toEqual(low);
      expect(keys).toContain('mid');
      const l = (k: string) => oklch(hexOf(`color-data-diverging-${k}`))!.l;
      const d = (k: string) => distanceFromSurface(hexOf(`color-data-diverging-${k}`));
      for (const k of low) {
        expect(Math.abs(l(`low-${k}`) - l(`high-${k}`)), k).toBeLessThan(0.03);
        // 番号が大きいほど、基準から遠い（背景から離れる）
        if (k !== '1') {
          expect(d(`low-${k}`)).toBeGreaterThan(d(`low-${Number(k) - 1}`));
          expect(d(`high-${k}`)).toBeGreaterThan(d(`high-${Number(k) - 1}`));
        }
      }
      expect(oklch(hexOf('color-data-diverging-mid'))!.c).toBeLessThan(0.02);
    });
  });

  describe('覆い（color-overlay-scrim）', () => {
    /** 半透明の色を背景に重ねた色（ブラウザと同じく、sRGB の値のまま混ぜる。比の計算まで 8 bit に丸めない） */
    const composite = (overlay: string, background: string) => {
      const toRgb = converter('rgb');
      const [f, b] = [toRgb(parse(overlay)!), toRgb(parse(background)!)];
      const a = f.alpha ?? 1;
      const mix = (x: number, y: number) => x * a + y * (1 - a);
      return { mode: 'rgb' as const, r: mix(f.r, b.r), g: mix(f.g, b.g), b: mix(f.b, b.b) };
    };

    it('透明度を持ち、tokens.ts の hex にも透明度が残る（#rrggbbaa）', () => {
      const scrim = tokens.get('color-overlay-scrim')!;
      expect(parse(String(scrim.value))!.alpha).toBeLessThan(1);
      expect(scrim.hex).toMatch(/^#[0-9a-f]{8}$/);
    });

    // 手前の面には、どちらのテーマでも border-control の線を付ける（説明に書く）。
    // 縁は面と線のどちらかが、覆いの重なった背景に対して 3:1 以上なら見分けられる（light は面、dark は線）
    it('どの背景に重ねても、手前の面の縁（面か border-control の線）が 3:1 以上になる（WCAG 1.4.11）', () => {
      const scrim = String(tokens.get('color-overlay-scrim')!.value);
      const edges = ['color-surface-default', 'color-border-control'].map(
        (name) => tokens.get(name)!.hex!,
      );
      const failures = [
        'color-surface-canvas',
        'color-surface-default',
        'color-surface-subtle',
      ].flatMap((bg) => {
        const behind = composite(scrim, tokens.get(bg)!.hex!);
        const ratio = Math.max(...edges.map((edge) => wcagContrast(edge, behind)));
        return ratio >= NON_TEXT_MIN ? [] : [`${bg} の上: ${ratio.toFixed(2)}:1`];
      });
      expect(failures).toEqual([]);
    });

    it('線（border-control）は手前の面の上で 3:1 以上（線そのものが面の上で見える）', () => {
      const ratio = wcagContrast(
        tokens.get('color-border-control')!.hex!,
        tokens.get('color-surface-default')!.hex!,
      );
      expect(ratio).toBeGreaterThanOrEqual(NON_TEXT_MIN);
    });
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

describe('覆いの説明', () => {
  it('手前の面には、どちらのテーマでも border-control の線を付けると、説明に書く', () => {
    expect(tokens.get('color-overlay-scrim')!.description).toContain(
      '手前の面（surface-default）の縁には、どちらのテーマでも border-control の線を付ける',
    );
  });
});
