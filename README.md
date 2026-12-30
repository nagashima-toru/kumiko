# kumiko

複数の Web アプリで共通に使うデザインシステム。デザイントークンと React の部品を、npm の公開パッケージとして配ります。各アプリは依存として取り込み、コピーはしません。

> トークン `@kumiko-ds/tokens`、React の部品 `@kumiko-ds/react`、アプリ向けの lint の共有設定 `@kumiko-ds/lint-config`、デザインガイド `@kumiko-ds/docs` を npm に公開しています（0.x）。

**Storybook（ガイド・トークン・部品の見本）: https://nagashima-toru.github.io/kumiko/**

## ガイドの読み方

デザインガイド（画面を作る前に・取り込み方・画面の配置の型・画面の確かめ方）の正本は [docs/](./docs) です。次の所から読めます。Storybook と llms.txt は main の最新、npm は入れた版のガイドです。アプリの中では、使っているトークンの版とずれないよう npm の方を読んでください。

| 読む人・場面                   | 場所                                                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| 人がブラウザで読む             | [Storybook](https://nagashima-toru.github.io/kumiko/) の「ガイド」                                                |
| アプリのリポジトリの中から読む | npm の [`@kumiko-ds/docs`](./packages/docs/README.md)（エージェントに読ませるための `CLAUDE.md` の 1 行もここに） |
| エージェントが URL から読む    | [llms.txt](https://nagashima-toru.github.io/kumiko/llms.txt)（ガイドの Markdown とパッケージの README への入口）  |

## 名前の由来

kumiko は、日本の木工の技法「組子（くみこ）」から取った名前です。人名ではありません。

組子は、細く割った木の小さな部材を、釘を使わずに組み合わせて、障子や欄間の模様を作ります。決まった形の小さな部品（トークン・部品）を組み合わせて、いろいろな画面を作るデザインシステムを、これになぞらえています。

## パッケージ

| パッケージ               | 場所                   | 内容                                                         |
| ------------------------ | ---------------------- | ------------------------------------------------------------ |
| `@kumiko-ds/tokens`      | `packages/tokens`      | デザイントークン（CSS 変数・Tailwind CSS v4 のテーマ・定数） |
| `@kumiko-ds/react`       | `packages/react`       | React の部品（ボタン・ダイアログ・表・入力の部品）           |
| `@kumiko-ds/lint-config` | `packages/lint-config` | アプリ向けの lint の共有設定（stylelint・ESLint）            |
| `@kumiko-ds/docs`        | `packages/docs`        | デザインガイド（`docs/` の Markdown）                        |

1.0.0 までは、機能追加も修正も patch（0.0.x）で出し、互換を壊す変更だけ minor（0.x.0）を上げます。アプリは `~0.0.4`（0.0.x の更新を受け取り、0.1.0 は受け取らない）で取り込んでください。`pnpm add` の既定の `^0.0.4` では 0.0.4 に固定されます。minor を上げるときは、使っているパッケージの CHANGELOG（[tokens](packages/tokens/CHANGELOG.md) など。各パッケージのフォルダにあります）の「壊れる点と移り方」を確かめてください。

## 使い方（Tailwind CSS v4 前提）

```sh
pnpm add @kumiko-ds/tokens
```

アプリの CSS で、`tokens.css`・`theme.css`・`base.css` の順に読み込みます。

```css
@import 'tailwindcss';
@import '@kumiko-ds/tokens/tokens.css';
@import '@kumiko-ds/tokens/theme.css'; /* 置き換えが済んだら theme-strict.css に替える */
@import '@kumiko-ds/tokens/base.css';
```

React の部品も使うときは、`@kumiko-ds/react` を足して `styles.css` を最後に読み込みます（[docs/adopting.md](./docs/adopting.md#部品を使う)）。

- `tokens.css`: CSS 変数（`--ds-color-action-primary-hover` など）。`html` に `data-theme="dark"` を付けると dark の値に替わる（[docs/adopting.md](./docs/adopting.md#dark-テーマ)）
- `theme.css`: CSS 変数を Tailwind の色・余白などとして登録（`bg-action-primary-default`、`p-inset-md` など）。Tailwind の既定の色は残すので、置き換えの途中でも画面は崩れません
- `theme-strict.css`: `theme.css` と同じ登録に加え、Tailwind の既定の色（`gray-500`・`white` など）を消します。置き換えが済んだアプリが、生の色の書き戻りを防ぐために使います
- `base.css`: 境界線の既定色・文字色・背景・フォーカスの隙間の色を semantic にします（`@layer base` なのでアプリの指定が勝ちます）
- グラフの系列・量・差の色は `color-data-*` を使います（[docs/adopting.md](./docs/adopting.md) の「グラフの色」）
- アプリ独自の色（区分・等級など）は `--color-app-*` の名前で、kumiko の後の `@theme inline` に書きます（別の変数を参照しても dark などの上書きに追従するように）。取り込みの手順・独自の色の決まり・Tailwind の色からの移行表は [docs/adopting.md](./docs/adopting.md) にあります
- アプリが参照してよいのは semantic のトークンだけです（primitive は参照しません）
- 書体は、アプリが `--font-noto-sans-jp` を用意すれば先頭で使います（Next.js なら `next/font` など）。用意しないアプリでは Noto Sans JP → Hiragino Sans → Yu Gothic → Meiryo の順に落ちます

JS から値が要る場合（グラフ・画像の書き出し）は定数と型を使います。

```ts
import { contrastRatio, cssVar, tokens } from '@kumiko-ds/tokens';

tokens['color-action-primary-default']; // '#155dfc'（hex。CSS は oklch）
cssVar('color-action-primary-default'); // 'var(--ds-color-action-primary-default)'
contrastRatio('#9a3412', tokens['color-surface-default']); // アプリが足した色のコントラスト比（WCAG）
```

## トークンの一覧の見方

Storybook の「トークン」に、色・文字・余白・角丸・影・画面幅を並べています（スマホの幅でも読めます）。

- 見本・名前（`color-text-primary`）・値・使いどころ（説明）を載せています。名前の前に `--ds-` を付けると CSS 変数です
- 色の「← color-gray-900」は、参照している primitive です。**アプリが参照してよいのは semantic だけ**で、primitive の CSS 変数を直接使うと stylelint が検出します（`pnpm lint`）
- 余白の段階の番号は Tailwind の `p-4` などと同じです（`space-4` = 16px）。Tailwind を使わない CSS から使うためのもので、`theme.css` には登録しません
- 値の元は Tailwind v4 の既定パレットです。CSS（`tokens.css`）は oklch のまま、`tokens.ts` だけ hex に丸めます（sRGB の外の色は近い値になります）。Tailwind の色との対応は [docs/adopting.md](./docs/adopting.md) の移行表にあります
- 文字の色は、説明にある背景の上でコントラスト 4.5:1 以上になることをテストで確かめています。`color-text-disabled` は無効の部品と飾り専用です
- 文字サイズ・行間・ダイアログの幅は rem です（ブラウザの文字サイズ設定に追従します）。画面幅（sm / md / lg）は Tailwind の既定と同じなので `theme.css` には登録せず、`tokens.ts` にだけ値があります
- 手元で見るには `pnpm --filter kumiko-storybook dev`

## 開発

Node は LTS（`.nvmrc`）、パッケージ管理は pnpm です。

```sh
pnpm install
pnpm check   # lint → typecheck → test → build（CI と同じ）
```

- トークンの定義は `packages/tokens/src/`（JSON）。`pnpm --filter @kumiko-ds/tokens build` で `dist/` に生成します
- バージョンは Changesets で管理します。変更を入れる PR では `pnpm changeset` で変更メモを足してください
- デザインガイドの正本は `docs/` です。`docs/` か `packages/docs/README.md` を変えたら、`@kumiko-ds/docs` の changeset を足します（無いと PR の検査が落ちます。`pnpm check` では確かめません）。npm に出さなくてよい変更は、PR にラベル `no-docs-release` を付けます。`@kumiko-ds/docs` は build でここから作ります（使う側のエージェントへの読ませ方は [packages/docs/README.md](./packages/docs/README.md)）
- 規約は [CLAUDE.md](./CLAUDE.md) を見てください

## ライセンス

MIT
