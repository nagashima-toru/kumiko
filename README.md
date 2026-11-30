# kumiko

複数の Web アプリで共通に使うデザインシステム。デザイントークンと React の部品を、npm の公開パッケージとして配ります。各アプリは依存として取り込み、コピーはしません。

> フェーズ1（トークン）の段階です。部品はまだなく、npm への公開もまだです。

**Storybook（トークンの見本）: https://nagashima-toru.github.io/kumiko/**

## パッケージ

| パッケージ          | 場所              | 内容                                                         |
| ------------------- | ----------------- | ------------------------------------------------------------ |
| `@kumiko-ds/tokens` | `packages/tokens` | デザイントークン（CSS 変数・Tailwind CSS v4 のテーマ・定数） |
| `@kumiko-ds/react`  | `packages/react`  | React の部品（今は空の骨組み）                               |

スコープ `@kumiko-ds` は仮の名前です。

## 使い方（Tailwind CSS v4 前提）

```sh
pnpm add @kumiko-ds/tokens
```

アプリの CSS で、`tokens.css` のあとに `theme.css` を読み込みます。

```css
@import 'tailwindcss';
@import '@kumiko-ds/tokens/tokens.css';
@import '@kumiko-ds/tokens/theme.css';
```

- `tokens.css`: CSS 変数（`--ds-color-action-primary-hover` など）。dark は `[data-theme="dark"]` で上書き
- `theme.css`: CSS 変数を Tailwind の色・余白などとして登録（`bg-action-primary-default`、`p-inset-md` など）
- アプリが参照してよいのは semantic のトークンだけです（primitive は参照しません）
- 書体は、アプリが `next/font` で `--font-noto-sans-jp` を用意する前提で先頭に置いています。用意しないアプリでは Noto Sans JP → Hiragino Sans → Yu Gothic → Meiryo の順に落ちます

JS から値が要る場合（グラフ・画像の書き出し）は定数と型を使います。

```ts
import { tokens, cssVar } from '@kumiko-ds/tokens';

tokens['color-action-primary-default']; // '#155dfc'（hex。CSS は oklch）
cssVar('color-action-primary-default'); // 'var(--ds-color-action-primary-default)'
```

## トークンの一覧の見方

Storybook の「トークン」に、色・文字・余白・角丸・影・画面幅を並べています（スマホの幅でも読めます）。

- 見本・名前（`color-text-primary`）・値・使いどころ（説明）を載せています。名前の前に `--ds-` を付けると CSS 変数です
- 色の「← color-gray-900」は、参照している primitive です。**アプリが参照してよいのは semantic だけ**で、primitive の CSS 変数を直接使うと stylelint が検出します（`pnpm lint`）
- 余白の段階の番号は Tailwind の `p-4` などと同じです（`space-4` = 16px）
- 値の元は Tailwind v4 の既定パレットです。CSS（`tokens.css`）は oklch のまま、`tokens.ts` だけ hex に丸めます（sRGB の外の色は近い値になります）。説明に、対応するアプリ側の色を書いています
- 文字の色は、説明にある背景の上でコントラスト 4.5:1 以上になることをテストで確かめています。`color-text-disabled` は無効の部品と飾り専用です
- 文字サイズ・行間は rem です（ブラウザの文字サイズ設定に追従します）。画面幅（sm / md / lg）は Tailwind の既定と同じなので `theme.css` には登録せず、`tokens.ts` にだけ値があります
- 手元で見るには `pnpm --filter kumiko-storybook dev`

## 開発

Node は LTS（`.nvmrc`）、パッケージ管理は pnpm です。

```sh
pnpm install
pnpm check   # lint → typecheck → test → build（CI と同じ）
```

- トークンの定義は `packages/tokens/src/`（JSON）。`pnpm --filter @kumiko-ds/tokens build` で `dist/` に生成します
- バージョンは Changesets で管理します。変更を入れる PR では `pnpm changeset` で変更メモを足してください
- 規約は [CLAUDE.md](./CLAUDE.md) を見てください

## ライセンス

MIT
