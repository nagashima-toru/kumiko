# @kumiko-ds/tokens

kumiko デザインシステムのデザイントークンです。CSS 変数・Tailwind CSS v4 のテーマ・TypeScript の定数を配ります。

```sh
npm install @kumiko-ds/tokens
```

```css
@import 'tailwindcss';
@import '@kumiko-ds/tokens/tokens.css';
@import '@kumiko-ds/tokens/theme.css'; /* 置き換えが済んだら theme-strict.css に替える */
@import '@kumiko-ds/tokens/base.css';
```

```ts
import { contrastRatio, cssVar, tokens, tokenValue } from '@kumiko-ds/tokens';
```

dark テーマは `html` に `data-theme="dark"` を付けると切り替わります（詳しくは下の取り込みの手順）。

1.0.0 までは、機能追加も修正も patch（0.0.x）で出し、互換を壊す変更だけ minor（0.x.0）を上げます。`~0.0.4` のように取り込むと、互換を保つ更新だけを受け取れます（`^0.0.4` では 0.0.4 に固定されます）。

- 使い方・トークンの一覧: https://github.com/nagashima-toru/kumiko#readme
- 取り込みの手順と Tailwind の色からの移行表: https://github.com/nagashima-toru/kumiko/blob/main/docs/adopting.md
- トークンの見本（Storybook）: https://nagashima-toru.github.io/kumiko/

アプリが参照してよいのは semantic のトークンだけです（primitive は参照しません）。

ライセンスは MIT です。
