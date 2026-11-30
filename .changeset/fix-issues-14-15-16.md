---
'@kumiko-ds/tokens': patch
---

長さを指定しない `transition`・`transition-colors` などの既定の長さ（`--default-transition-duration`）を `theme.css` に登録し、`motion-duration-fast` にした。動きを減らす設定（prefers-reduced-motion: reduce）で 150ms が残らなくなった（WCAG 2.3.3）。success・warning・danger の solid の説明から、白い文字との比の数字を外した（色を変えると古くなるため。比は Storybook が計算して表示し、説明に数字を書かないことをテストで確かめる）。コントラストのテストの名前を中身に合わせた。色の値は変えていない。
