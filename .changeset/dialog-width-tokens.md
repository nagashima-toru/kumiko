---
'@kumiko-ds/tokens': patch
---

ダイアログの幅の上限 `size-dialog-sm`（24rem。短い入力や結果の知らせ）・`size-dialog-md`（28rem。ふつうの入力。既定）・`size-dialog-lg`（56rem。表やグラフなど幅の要る中身）を足す。`theme.css` には登録しない（Tailwind の `max-w-*` を使う）
