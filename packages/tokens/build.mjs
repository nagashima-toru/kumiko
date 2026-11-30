// デザイントークンのビルド。JSON（src/）から dist/ に 3 つの出力を生成する。
//   tokens.css … CSS 変数（:root と [data-theme="dark"]）
//   theme.css  … Tailwind CSS v4 の @theme（semantic のみ登録）
//   tokens.ts  … JS から値が要る場合の定数と型（semantic のみ）
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { displayable, formatHex, parse } from 'culori';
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
  // 押せる部品の大きさだけ h-target-default などで使えるようにする（フォーカスの枠の太さなどは登録しない）
  size: (rest) => (rest.startsWith('target-') ? `--spacing-${rest}` : null),
  // duration-fast / duration-normal / duration-slow で使えるようにする（Tailwind v4 の duration-* は --transition-duration-* を読む）
  'motion-duration': (rest) => `--transition-duration-${rest}`,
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
 * 色の値を hex にする（グラフ・画像・PDF の書き出し用）。CSS では oklch のまま持つ。
 * sRGB に収まらない色は近い値に丸められるので、丸めたかどうかも返す。
 */
function toHex(value) {
  const color = typeof value === 'string' ? parse(value) : undefined;
  if (!color) return undefined;
  return { hex: formatHex(color), rounded: !displayable(color) };
}

const GAMUT_NOTE =
  'sRGB の外にある色なので、tokens.ts の hex は近い値に丸めている（CSS は oklch のまま）';

/** 接頭辞なしのトークン名（例: color-action-primary-hover） */
const baseName = (token) => token.path.join('-');

StyleDictionary.registerFormat({
  name: 'kumiko/tailwind-theme',
  format: ({ dictionary }) => {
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
    // inline: ユーティリティが var(--ds-*) を直接参照し、[data-theme="dark"] の上書きに追従する
    // --color-*: initial で Tailwind 標準の色を消し、色は semantic だけにする（余白は p-4 などの基準を残す）
    return `/* ${HEADER} */\n@theme inline {\n  --color-*: initial;\n${lines.join('\n')}\n}\n`;
  },
});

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
      '/** semantic トークンの値（light テーマ）。グラフや画像の書き出しなど、JS で値が要る場合に使う。色は hex（CSS は oklch で、sRGB の外の色は近い値に丸めている）。文字サイズ・行間は rem。 */',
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
    ].join('\n');
  },
});

// Storybook のトークンのページ用（配布しない）。名前・値・説明・層・参照元を持つ。
StyleDictionary.registerFormat({
  name: 'kumiko/meta',
  format: ({ dictionary }) => {
    const meta = dictionary.allTokens.map((token) => {
      const original = token.original.$value;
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
        ref:
          typeof original === 'string' && /^\{.+\}$/.test(original)
            ? original.slice(1, -1).replaceAll('.', '-')
            : null,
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

  // 動きを減らす設定（WCAG 2.3.3）: 動きの時間をほぼ 0 にする。
  // 0ms だと transition の長さが 0 になり transitionend が発火しないので、見た目は 0 と同じ 0.01ms にする
  const { allTokens } = await light.getPlatformTokens('css');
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
    if (destination === 'tokens.css') {
      if (hasDark) {
        body = `${body.trimEnd()}\n\n${darkOutput.output.replace(/^\/\*\*[\s\S]*?\*\/\s*/, '')}`;
      }
      if (reducedMotion) body = `${body.trimEnd()}\n\n${reducedMotion}`;
    }
    await writeFile(path.join(outDir, destination), body);
    written.push(destination);
  }
  return written;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const written = await build();
  console.log(`tokens: ${written.join(', ')} を dist/ に生成しました`);
}
