# kumiko

複数の Web アプリで共通に使うデザインシステム。デザイントークンと React の部品を、npm の公開パッケージとして配ります。各アプリは依存として取り込み、コピーはしません。

> フェーズ0（骨組み）の段階です。トークンの値は仮で、部品はまだありません。npm への公開もまだです。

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
- `theme.css`: CSS 変数を Tailwind の色・余白として登録（`bg-action-primary-default`、`p-inset-md` など）
- アプリが参照してよいのは semantic のトークンだけです（primitive は参照しません）

JS から値が要る場合（グラフ・画像の書き出し）は定数と型を使います。

```ts
import { tokens, cssVar } from '@kumiko-ds/tokens';

tokens['color-action-primary-default']; // '#2563eb'
cssVar('color-action-primary-default'); // 'var(--ds-color-action-primary-default)'
```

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
