// Storybook のページ用に、トークンのビルドが出す tokens.meta.json を読む（配布物には含まれない）。
// 先に `pnpm --filter @kumiko-ds/tokens build` が要る（storybook の dev / build が実行する）。
import meta from '../../../packages/tokens/dist/tokens.meta.json';

export interface TokenInfo {
  /** 接頭辞なしの名前（color-action-primary-hover） */
  name: string;
  /** CSS 変数名（--ds-color-action-primary-hover） */
  cssVar: string;
  layer: 'primitive' | 'semantic' | 'component' | 'theme';
  /** 解決後の値（oklch(...) や 1rem） */
  value: string | number;
  /** 色の hex（グラフ・画像の書き出し用の値。tokens.ts と同じ） */
  hex: string | null;
  /** 文字の色が想定する背景のトークン名 */
  on: string[];
  /** 想定する背景の上で必要なコントラスト比（本文 7、非文字 3。無ければ 4.5） */
  minContrast: number | null;
  description: string;
  /** 参照先の primitive の名前 */
  ref: string | null;
  /** dark テーマで上書きされた値。上書きが無ければ null */
  dark: Pick<TokenInfo, 'value' | 'hex' | 'ref'> | null;
}

const raw = meta as TokenInfo[];

/** いま表示しているテーマ（ツールバーで切り替え。preview.ts が html の data-theme に書く） */
export const currentTheme = (): 'light' | 'dark' =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

/** いまのテーマの値に差し替えたトークン（dark なら、上書きされた値・hex・参照先を使う） */
const all = (): TokenInfo[] =>
  currentTheme() === 'dark' ? raw.map((t) => (t.dark ? { ...t, ...t.dark } : t)) : raw;

/** semantic のトークンを、名前の接頭辞（例: 'color-text-'）で絞り込む */
export function semanticTokens(prefix: string): TokenInfo[] {
  return all().filter((t) => t.layer === 'semantic' && t.name.startsWith(prefix));
}

/** 名前の接頭辞を除いた残り（color-text-primary → primary） */
export const shortName = (token: TokenInfo, prefix: string) => token.name.slice(prefix.length);

/** var() で参照する式。ページの見本は CSS 変数を使い、dark にも追従させる */
export const varOf = (token: TokenInfo) => `var(${token.cssVar})`;

/** rem を px に直した表示（1rem = 16px） */
export const remToPx = (value: string | number) => {
  const m = /^([\d.]+)rem$/.exec(String(value));
  return m ? `${Number(m[1]) * 16}px` : String(value);
};

export const tokenByName = (name: string): TokenInfo | undefined =>
  all().find((t) => t.name === name);

/** hex（#rrggbb）の相対輝度（WCAG） */
function luminance(hex: string): number {
  // 透明度つき（#rrggbbaa）などを黙って不透明として計算しないよう、#rrggbb 以外は止める
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`#rrggbb の色ではありません: ${hex}`);
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 2 色のコントラスト比（WCAG） */
export function contrastRatio(fgHex: string, bgHex: string): number {
  const [a, b] = [luminance(fgHex), luminance(bgHex)].sort((x, y) => y - x) as [number, number];
  return (a + 0.05) / (b + 0.05);
}

/** 想定する背景を持つトークン（文字・アイコン・線・フォーカスの輪） */
export const tokensWithBackground = (): TokenInfo[] =>
  all().filter((t) => t.layer === 'semantic' && t.on.length > 0);
