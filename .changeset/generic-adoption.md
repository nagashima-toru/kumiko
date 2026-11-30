---
'@kumiko-ds/tokens': patch
---

汎用のデザインシステムとして、アプリが段階的に取り込めるようにした。

- `theme.css` は Tailwind 標準の色を消さないようにした（置き換えの途中でも画面が崩れない）。色を消すのは新しい `theme-strict.css`（置き換えが済んだアプリ用）
- `base.css` を足した（境界線の既定色・文字色・背景・フォーカスの隙間の色を semantic にする。dark でフォーカスの隙間が白く残らない）
- `tokens.ts` にコントラスト比の関数 `contrastRatio` を足した（アプリが足した色の確かめ用）
- トークンの説明から、特定のアプリでの使用回数や「アプリの〜に対応」を外した。Tailwind の色との対応は `docs/adopting.md` の移行表に移した
- アプリ独自の色の決まり（`--color-app-*`、kumiko の後の `@theme` に書く）を `docs/adopting.md` に書いた
