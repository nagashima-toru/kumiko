// Storybook のページ用に、トークンのビルドが出す tokens.meta.json を読む（配布物には含まれない）。
// 先に `pnpm --filter @kumiko-ds/tokens build` が要る（storybook の dev / build が実行する）。
import meta from '../../../packages/tokens/dist/tokens.meta.json';

export interface TokenInfo {
  /** 接頭辞なしの名前（color-action-primary-hover） */
  name: string;
  /** CSS 変数名（--ds-color-action-primary-hover） */
  cssVar: string;
  layer: 'primitive' | 'semantic' | 'component' | 'theme';
  /** 解決後の値（#1447e6 や 16px） */
  value: string | number;
  description: string;
  /** 参照先の primitive の名前 */
  ref: string | null;
}

const all = meta as TokenInfo[];

/** semantic のトークンを、名前の接頭辞（例: 'color-text-'）で絞り込む */
export function semanticTokens(prefix: string): TokenInfo[] {
  return all.filter((t) => t.layer === 'semantic' && t.name.startsWith(prefix));
}

/** 名前の接頭辞を除いた残り（color-text-primary → primary） */
export const shortName = (token: TokenInfo, prefix: string) => token.name.slice(prefix.length);

/** var() で参照する式。ページの見本は CSS 変数を使い、将来の dark にも追従させる */
export const varOf = (token: TokenInfo) => `var(${token.cssVar})`;
