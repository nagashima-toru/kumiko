// デザイントークンのビルド。JSON（src/）から dist/ に生成する。
//   tokens.css       … CSS 変数（:root と [data-theme="dark"]）
//   theme.css        … Tailwind CSS v4 の @theme（semantic のみ登録。Tailwind の色は残す）
//   theme-strict.css … theme.css と同じ登録に加え、Tailwind の色を消す（置き換えが済んだアプリ用）
//   base.css         … 要素の既定の見た目（境界線の色・文字色・背景・フォーカスの隙間の色）
//   tokens.ts        … JS から値が要る場合の定数と型（semantic のみ）とコントラスト比の関数
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { displayable, formatHex, formatHex8, parse } from 'culori';
import StyleDictionary from 'style-dictionary';

const root = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(root, 'src');

/** CSS 変数の接頭辞 */
export const PREFIX = 'ds';

/**
 * トークンのカテゴリ（パスの先頭）→ Tailwind v4 のテーマ変数名。
 * null を返したトークンは登録しない。
 */
const TAILWIND_VARIABLE = {
  color: (rest) => `--color-${rest}`,
  // 数字の段階（space-4 など）は Tailwind が基準（--spacing）から作る p-4 と同じ値なので登録しない
  space: (rest) => (/^\d+(-\d+)?$/.test(rest) ? null : `--spacing-${rest}`),
  'font-family': (rest) => `--font-${rest}`,
  'font-size': (rest) => `--text-${rest}`,
  'line-height': (rest) => (rest === 'body' ? '--leading-body' : `--text-${rest}--line-height`),
  'font-weight': (rest) => `--font-weight-${rest}`,
  radius: (rest) => `--radius-${rest}`,
  shadow: (rest) => `--shadow-${rest}`,
  // 押せる部品の大きさだけ h-target-default などで使えるようにする（フォーカスの枠の太さなどは登録しない。
  // ダイアログの幅は、Tailwind の max-w-sm / max-w-md / max-w-4xl と同じ値なので登録しない）
  size: (rest) => (rest.startsWith('target-') ? `--spacing-${rest}` : null),
  // duration-fast / duration-normal / duration-slow で使えるようにする（Tailwind v4 の duration-* は --transition-duration-* を読む）
  'motion-duration': (rest) => `--transition-duration-${rest}`,
  // z-sticky / z-overlay で使えるようにする（z-10 などの数字のクラスは Tailwind のまま）
  'z-index': (rest) => `--z-index-${rest}`,
  // メディアクエリの中では var() が使えないため登録しない（Tailwind の既定 sm / md / lg と同じ値）
  breakpoint: () => null,
};

/** prefers-reduced-motion: reduce のときの動きの時間。0ms にしない（transitionend が発火しなくなるため） */
export const REDUCED_MOTION_DURATION = '0.01ms';

const HEADER = '自動生成ファイル。直接編集しない（packages/tokens/src を編集して build する）。';

/** 定義元ファイルから層（primitive / semantic / component / theme）を判定する */
export function layerOf(token) {
  const rel = path.relative(srcDir, token.filePath).split(path.sep)[0];
  return rel === 'themes' ? 'theme' : rel;
}

/**
 * 色の値を hex にする（グラフ・画像・PDF の書き出し用）。CSS では oklch のまま持つ。透明度つきの色は #rrggbbaa。
 * sRGB に収まらない色は近い値に丸められるので、丸めたかどうかも返す。
 */
function toHex(value) {
  const color = typeof value === 'string' ? parse(value) : undefined;
  if (!color) return undefined;
  // 透明度つきの色（覆いなど）は #rrggbbaa にする。#rrggbb にすると透明度が落ちる
  const translucent = color.alpha !== undefined && color.alpha < 1;
  return {
    hex: translucent ? formatHex8(color) : formatHex(color),
    rounded: !displayable(color),
  };
}

const GAMUT_NOTE =
  'sRGB の外にある色なので、tokens.ts の hex は近い値に丸めている（CSS は oklch のまま）';

/** 接頭辞なしのトークン名（例: color-action-primary-hover） */
const baseName = (token) => token.path.join('-');

/** semantic を Tailwind v4 のテーマ変数として登録する行 */
function themeLines(dictionary) {
  const lines = dictionary.allTokens.flatMap((token) => {
    const [category, ...rest] = token.path;
    const toVariable = TAILWIND_VARIABLE[category];
    if (!toVariable) throw new Error(`Tailwind のテーマ変数が未定義のカテゴリ: ${category}`);
    const variable = toVariable(rest.join('-'));
    return variable ? [`  ${variable}: var(--${token.name});`] : [];
  });
  // 長さを指定しない transition・transition-colors などは --default-transition-duration（Tailwind の既定 150ms）を使う。
  // 動きを減らす設定（WCAG 2.3.3）でも 150ms が残らないよう、fast（reduce のとき 0.01ms）にする
  const hasFast = dictionary.allTokens.some((t) => baseName(t) === 'motion-duration-fast');
  if (hasFast)
    lines.push(`  --default-transition-duration: var(--${PREFIX}-motion-duration-fast);`);
  return lines;
}

// inline: ユーティリティが var(--ds-*) を直接参照し、[data-theme="dark"] の上書きに追従する
StyleDictionary.registerFormat({
  name: 'kumiko/tailwind-theme',
  format: ({ dictionary }) =>
    `/* ${HEADER} */\n@theme inline {\n${themeLines(dictionary).join('\n')}\n}\n`,
});

// strict: --color-*: initial で Tailwind 標準の色（gray-500・white など）を消し、色は semantic だけにする。
// 消したあとに登録しないと kumiko の色まで消えるので、1 つの @theme の先頭に置く。余白は p-4 などの基準を残す
StyleDictionary.registerFormat({
  name: 'kumiko/tailwind-theme-strict',
  format: ({ dictionary }) =>
    `/* ${HEADER} */\n@theme inline {\n  --color-*: initial;\n${themeLines(dictionary).join('\n')}\n}\n`,
});

/**
 * 要素の既定の見た目。Tailwind を使わないアプリでも効くように素の CSS で書き、
 * アプリの指定（ユーティリティ・アプリの CSS）が勝つよう @layer base に入れる。
 * Tailwind v4 は同じ名前の base 層にまとめる。
 */
export const BASE_CSS = `/* ${HEADER} */
@layer base {
  /* 境界線の既定色。Tailwind v4 の既定（currentColor）だと border だけで濃い線になるため */
  *,
  ::before,
  ::after,
  ::backdrop,
  ::file-selector-button {
    border-color: var(--${PREFIX}-color-border-default);
  }

  /* フォームの部品・スクロールバーの明暗をテーマに合わせる */
  :root {
    color-scheme: light;
  }

  [data-theme='dark'] {
    color-scheme: dark;
  }

  html {
    color: var(--${PREFIX}-color-text-primary);
    background-color: var(--${PREFIX}-color-surface-canvas);
  }

  /* フォーカスの輪と部品の隙間（ring-offset）の色。Tailwind の既定は白のままで、dark テーマで白い隙間が出るため */
  * {
    --tw-ring-offset-color: var(--${PREFIX}-color-surface-default);
  }
}
`;

// アプリが自分で足した色（グラフの系列・独自の区分など）も基準を満たすか確かめられるよう、依存なしで公開する
const CONTRAST_TS = `/** hex（#rgb・#rrggbb）の相対輝度（WCAG 2.2） */
function relativeLuminance(hex: string): number {
  const value = hex.trim();
  if (/^#?([0-9a-f]{4}|[0-9a-f]{8})$/i.test(value))
    throw new Error(\`透明度つきの色は測れません: \${hex}（背景に重ねた不透明の色にしてから渡す）\`);
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (!m) throw new Error(\`hex の色ではありません: \${hex}\`);
  const h = m[1]!.length === 3 ? [...m[1]!].map((c) => c + c).join('') : m[1]!;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = Number.parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * 2 色のコントラスト比（WCAG 2.2。1〜21）。アプリが足した色の確かめに使う。
 * 受け付けるのは不透明の hex（#rgb・#rrggbb）だけ。oklch は hex に変換し、透明度つきの色（覆いの #rrggbbaa など）は背景に重ねた不透明の色にしてから渡す（それ以外はエラー）。
 * 基準: 本文 7:1（1.4.6）、それ以外の文字 4.5:1（1.4.3）、意味を伝えるアイコン・線・部品の境界 3:1（1.4.11）。
 * @example contrastRatio('#c10007', tokens['color-surface-default']) >= 4.5
 */
export function contrastRatio(foreground: string, background: string): number {
  const [a, b] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (x, y) => y - x,
  ) as [number, number];
  return (a + 0.05) / (b + 0.05);
}
`;

StyleDictionary.registerFormat({
  name: 'kumiko/typescript',
  format: ({ dictionary }) => {
    const entries = dictionary.allTokens.map((token) => {
      const hex = token.$type === 'color' ? toHex(token.$value) : undefined;
      const value = hex ? hex.hex : token.$value;
      const note = hex?.rounded ? ' // sRGB の外。hex は近い値に丸めた' : '';
      return `  ${JSON.stringify(baseName(token))}: ${JSON.stringify(value)},${note}`;
    });
    return [
      `// ${HEADER}`,
      '/** semantic トークンの値（light テーマ。dark で変わる値は darkTokens）。グラフや画像の書き出しなど、JS で値が要る場合に使う。色は hex（CSS は oklch で、sRGB の外の色は近い値に丸めている。透明度つきの色は #rrggbbaa）。文字サイズ・行間・ダイアログの幅は rem。 */',
      'export const tokens = {',
      ...entries,
      '} as const;',
      '',
      'export type TokenName = keyof typeof tokens;',
      '',
      `/** CSS 変数の参照（例: cssVar('color-action-primary-hover') → 'var(--${PREFIX}-color-action-primary-hover)'） */`,
      'export function cssVar(name: TokenName): string {',
      `  return \`var(--${PREFIX}-\${name})\`;`,
      '}',
      '',
      CONTRAST_TS,
    ].join('\n');
  },
});

// Storybook のトークンのページ用（配布しない）。名前・値・説明・層・参照元を持つ。
StyleDictionary.registerFormat({
  name: 'kumiko/meta',
  format: ({ dictionary }) => {
    const meta = dictionary.allTokens.map((token) => {
      const hex = token.$type === 'color' ? toHex(token.$value) : undefined;
      const on = token.$extensions?.kumiko?.on;
      const description = [
        token.$description ?? '',
        on?.length ? `想定する背景: ${on.join('・')}` : '',
        hex?.rounded ? GAMUT_NOTE : '',
      ]
        .filter(Boolean)
        .join('。');
      return {
        name: baseName(token),
        cssVar: `--${token.name}`,
        layer: layerOf(token),
        type: token.$type,
        value: token.$value,
        hex: hex?.hex ?? null,
        on: on ?? [],
        minContrast: token.$extensions?.kumiko?.minContrast ?? null,
        description,
        // 参照先（primitive）の名前。直接の値なら null
        ref: refOf(token),
      };
    });
    return `${JSON.stringify(meta, null, 2)}\n`;
  },
});

const sources = (...dirs) => dirs.map((d) => path.join(srcDir, d, '**/*.json'));
const lightSources = sources('primitive', 'semantic', 'component');
const darkSources = sources('themes');

function createDictionary({ source, include, files, warnings = 'error' }) {
  return new StyleDictionary({
    log: { verbosity: 'silent', warnings },
    include,
    source,
    platforms: {
      css: {
        transformGroup: 'css',
        prefix: PREFIX,
        buildPath: '',
        log: { warnings },
        files,
      },
    },
  });
}

/** 参照先（primitive）の名前。直接の値なら null */
const refOf = (token) => {
  const original = token.original.$value;
  return typeof original === 'string' && /^\{.+\}$/.test(original)
    ? original.slice(1, -1).replaceAll('.', '-')
    : null;
};

/** meta の各トークンに、dark テーマで上書きされた値（dark）を足す。上書きが無ければ null */
function withDarkMeta(json, darkTokens) {
  const byName = new Map(darkTokens.map((t) => [baseName(t), t]));
  const meta = JSON.parse(json).map((entry) => {
    const token = byName.get(entry.name);
    const hex = token && token.$type === 'color' ? toHex(token.$value) : undefined;
    return {
      ...entry,
      dark: token ? { value: token.$value, hex: hex?.hex ?? null, ref: refOf(token) } : null,
    };
  });
  return `${JSON.stringify(meta, null, 2)}\n`;
}

/** tokens.ts に、dark テーマで値が変わるトークンの定数（darkTokens）を足す */
function withDarkTs(ts, darkTokens) {
  const entries = darkTokens.map((token) => {
    const hex = token.$type === 'color' ? toHex(token.$value) : undefined;
    const value = hex ? hex.hex : token.$value;
    const note = hex?.rounded ? ' // sRGB の外。hex は近い値に丸めた' : '';
    return `  ${JSON.stringify(baseName(token))}: ${JSON.stringify(value)},${note}`;
  });
  return [
    ts.trimEnd(),
    '',
    '/** dark テーマ（[data-theme="dark"]）で上書きするトークン（themes/dark.json）。ここに無いトークンは tokens と同じ値。形は tokens と同じ */',
    'export const darkTokens = {',
    ...entries,
    '} as const satisfies Partial<Record<TokenName, string | number>>;',
    '',
    '/** テーマ（light が既定。dark は html の data-theme="dark"） */',
    "export type Theme = 'light' | 'dark';",
    '',
    '/** テーマを指定して値を得る（グラフ・画像の書き出しなど、JS で値が要る場合）。色なら string の型になる */',
    'export function tokenValue<N extends TokenName>(',
    '  name: N,',
    "  theme: Theme = 'light',",
    '): (typeof tokens)[N] | (N extends keyof typeof darkTokens ? (typeof darkTokens)[N] : never) {',
    "  if (theme === 'dark' && name in darkTokens) return darkTokens[name as keyof typeof darkTokens] as never;",
    '  return tokens[name];',
    '}',
    '',
  ].join('\n');
}

/** tokens.ts に、primitive と semantic の名前の一覧を足す（lint の規則が、入れた版と同じ一覧で判定するため） */
function withNamesTs(ts, allTokens) {
  const names = (layer) =>
    allTokens
      .filter((token) => layerOf(token) === layer)
      .map((token) => `  ${JSON.stringify(baseName(token))},`);
  return [
    ts.trimEnd(),
    '',
    '/** primitive のトークンの名前。lint の規則が、アプリが primitive を直接使っていないか確かめるのに使う。アプリはこの名前の値を参照しない */',
    'export const primitiveNames = [',
    ...names('primitive'),
    '] as const;',
    '',
    '/** semantic のトークンの名前（アプリが参照してよい名前）。lint の規則が、使ってよい名前の一覧として使う */',
    'export const semanticNames = [',
    ...names('semantic'),
    '] as const;',
    '',
  ].join('\n');
}

/**
 * ビルドして outDir に書き出す。
 * @param {string} [outDir]
 * @returns {Promise<string[]>} 書き出したファイル名
 */
export async function build(outDir = path.join(root, 'dist')) {
  const light = createDictionary({
    source: lightSources,
    files: [
      {
        destination: 'tokens.css',
        format: 'css/variables',
        options: { selector: ':root', outputReferences: true },
      },
      {
        destination: 'theme.css',
        format: 'kumiko/tailwind-theme',
        filter: (token) => layerOf(token) === 'semantic',
      },
      {
        destination: 'theme-strict.css',
        format: 'kumiko/tailwind-theme-strict',
        filter: (token) => layerOf(token) === 'semantic',
      },
      { destination: 'tokens.meta.json', format: 'kumiko/meta' },
      {
        destination: 'tokens.ts',
        format: 'kumiko/typescript',
        filter: (token) => layerOf(token) === 'semantic',
      },
    ],
  });
  const outputs = await light.formatPlatform('css');

  // dark: light の全トークンを土台に themes/ で上書きし、上書き分だけを出力する
  const dark = createDictionary({
    include: lightSources,
    source: darkSources,
    // themes/ が空のときは出力なし（エラーにしない）
    warnings: 'disabled',
    files: [
      {
        destination: 'tokens.dark.css',
        format: 'css/variables',
        filter: (token) => layerOf(token) === 'theme',
        options: {
          selector: '[data-theme="dark"]',
          outputReferences: true,
        },
      },
    ],
  });
  const [darkOutput] = await dark.formatPlatform('css');
  const hasDark = Boolean(darkOutput?.output);
  const darkTokens = hasDark
    ? (await dark.getPlatformTokens('css')).allTokens.filter((t) => layerOf(t) === 'theme')
    : [];

  const { allTokens } = await light.getPlatformTokens('css');

  // 動きを減らす設定（WCAG 2.3.3）: 動きの時間をほぼ 0 にする。
  // 0ms だと transition の長さが 0 になり transitionend が発火しないので、見た目は 0 と同じ 0.01ms にする
  const motion = allTokens.filter(
    (token) => layerOf(token) === 'semantic' && token.path[0] === 'motion-duration',
  );
  const reducedMotion = motion.length
    ? `@media (prefers-reduced-motion: reduce) {\n  :root {\n${motion
        .map((token) => `    --${token.name}: ${REDUCED_MOTION_DURATION};`)
        .join('\n')}\n  }\n}\n`
    : '';

  await mkdir(outDir, { recursive: true });
  const written = [];
  for (const { destination, output } of outputs) {
    let body = output;
    if (destination === 'tokens.meta.json') body = withDarkMeta(body, darkTokens);
    if (destination === 'tokens.ts') body = withNamesTs(withDarkTs(body, darkTokens), allTokens);
    if (destination === 'tokens.css') {
      if (hasDark) {
        body = `${body.trimEnd()}\n\n${darkOutput.output.replace(/^\/\*\*[\s\S]*?\*\/\s*/, '')}`;
      }
      if (reducedMotion) body = `${body.trimEnd()}\n\n${reducedMotion}`;
    }
    await writeFile(path.join(outDir, destination), body);
    written.push(destination);
  }
  await writeFile(path.join(outDir, 'base.css'), BASE_CSS);
  written.push('base.css');
  return written;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const written = await build();
  console.log(`tokens: ${written.join(', ')} を dist/ に生成しました`);
}
