---
'@kumiko-ds/tokens': patch
---

dark テーマを入れました。`html` に `data-theme="dark"` を付けると、semantic の色が dark の値に替わります（覆いの `overlay-scrim` は light と同じ）。light の値は変わりません。

- `tokens.css`: `[data-theme="dark"]` で semantic の色と影を上書きします（影は形が同じで、暗い背景でも見えるよう濃くしています）
- `base.css`: `color-scheme` を `:root` で `light`、`[data-theme="dark"]` で `dark` にします（フォームの部品・スクロールバーの明暗がテーマに合います）
- `tokens.ts`: dark で変わる値の `darkTokens` と、テーマを指定して値を得る `tokenValue(name, theme)` を足しました
- dark では、覆いの上のダイアログの縁に `border-control` の線を付けてください（面と覆いの明るさが近く、縁の 3:1 に届かないため）
- Tailwind の `dark:` を使うアプリは、`@custom-variant dark (&:where([data-theme='dark'], [data-theme='dark'] *));` で kumiko と同じ条件にそろえてください
- トークンの説明を、どちらのテーマでも合う書き方にしました（「白い文字」→「反転の文字（text-inverse）」など）

更新すると見た目が変わりうる点:

- すでに独自に `data-theme="dark"` を付けているアプリでは、kumiko の色も dark に替わります
- `base.css` の `:root { color-scheme: light }` は、`<meta name="color-scheme" content="light dark">` より優先されます。OS が dark のときに暗いフォームの部品が出ていたアプリでは、明るい部品になります（kumiko の色が light なので、そろう向きの変化です）
