---
'@kumiko-ds/tokens': patch
---

`action-selected-text`・`action-selected-bg` の使い方を補う。選択中の下線・印は `action-selected-text` の色で付ける（WCAG 1.4.11）。`action-selected-bg` の上に載せてよい文字は `action-selected-text` と `text-primary` だけ。`action-selected-text` は `surface-subtle` の上でも 4.5:1 以上をテストで確かめる。フォーカスの輪は塗りの内側に描かず `ring-offset` を付ける
