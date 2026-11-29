// デザイントークンのビルド。JSON（src/）から dist/ に 3 つの出力を生成する。
//   tokens.css … CSS 変数（:root と [data-theme="dark"]）
//   theme.css  … Tailwind CSS v4 の @theme（semantic のみ登録）
//   tokens.ts  … JS から値が要る場合の定数と型（semantic のみ）
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import StyleDictionary from 'style-dictionary';

const root = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(root, 'src');

/** CSS 変数の接頭辞 */
export const PREFIX = 'ds';

/** トークンのカテゴリ（パスの先頭）→ Tailwind v4 の名前空間 */
const TAILWIND_NAMESPACE = {
  color: 'color',
  space: 'spacing',
};

const HEADER = '自動生成ファイル。直接編集しない（packages/tokens/src を編集して build する）。';

/** 定義元ファイルから層（primitive / semantic / component / theme）を判定する */
export function layerOf(token) {
  const rel = path.relative(srcDir, token.filePath).split(path.sep)[0];
  return rel === 'themes' ? 'theme' : rel;
}

/** 接頭辞なしのトークン名（例: color-action-primary-hover） */
const baseName = (token) => token.path.join('-');

StyleDictionary.registerFormat({
  name: 'kumiko/tailwind-theme',
  format: ({ dictionary }) => {
    const lines = dictionary.allTokens.map((token) => {
      const [category, ...rest] = token.path;
      const ns = TAILWIND_NAMESPACE[category];
      if (!ns) throw new Error(`Tailwind の名前空間が未定義のカテゴリ: ${category}`);
      return `  --${ns}-${rest.join('-')}: var(--${token.name});`;
    });
    // inline: ユーティリティが var(--ds-*) を直接参照し、[data-theme="dark"] の上書きに追従する
    // --color-*: initial で Tailwind 標準の色を消し、色は semantic だけにする（余白は p-4 などの基準を残す）
    return `/* ${HEADER} */\n@theme inline {\n  --color-*: initial;\n${lines.join('\n')}\n}\n`;
  },
});

StyleDictionary.registerFormat({
  name: 'kumiko/typescript',
  format: ({ dictionary }) => {
    const entries = dictionary.allTokens.map(
      (token) => `  ${JSON.stringify(baseName(token))}: ${JSON.stringify(token.$value)},`,
    );
    return [
      `// ${HEADER}`,
      '/** semantic トークンの値（light テーマ）。グラフや画像の書き出しなど、JS で値が要る場合に使う。 */',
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

  await mkdir(outDir, { recursive: true });
  const written = [];
  for (const { destination, output } of outputs) {
    const body =
      destination === 'tokens.css' && hasDark
        ? `${output.trimEnd()}\n\n${darkOutput.output.replace(/^\/\*\*[\s\S]*?\*\/\s*/, '')}`
        : output;
    await writeFile(path.join(outDir, destination), body);
    written.push(destination);
  }
  return written;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const written = await build();
  console.log(`tokens: ${written.join(', ')} を dist/ に生成しました`);
}
