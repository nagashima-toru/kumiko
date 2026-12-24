# @kumiko-ds/react

kumiko デザインシステムの React の部品です。色・余白・文字は `@kumiko-ds/tokens` の semantic のトークンだけで作ります。

> 準備中です。部品はまだなく、npm にも公開していません。

## 使い方

`@kumiko-ds/tokens`・`react`・`react-dom`（18 か 19）は peer の依存です。アプリで入れてください。

見た目は素の CSS で配ります。アプリの CSS で、トークンの後に `styles.css` を読み込みます。

```css
@import 'tailwindcss'; /* Tailwind CSS v4 を使うアプリだけ */
@import '@kumiko-ds/tokens/tokens.css';
@import '@kumiko-ds/tokens/theme.css'; /* Tailwind CSS v4 を使うアプリだけ */
@import '@kumiko-ds/tokens/base.css';
@import '@kumiko-ds/react/styles.css';
```

- 部品の見た目は `@layer components` に入っています。Tailwind のクラスや、レイヤーに入れないアプリの CSS が勝ちます
- 部品のクラス名は `ds-` で始まります。アプリのクラス名には使わないでください

ライセンスは MIT です。
