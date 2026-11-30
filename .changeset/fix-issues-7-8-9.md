---
'@kumiko-ds/tokens': patch
---

白い文字は status の solid のうち danger-solid だけに載せると明記し、テストを足した（success・warning の塗りは白い文字が 4.5:1 に届かないため、アイコンと線用）。動きを減らす設定（prefers-reduced-motion: reduce）の動きの時間を 0ms から 0.01ms にした（0ms だと transitionend が発火しない）。動きの時間を `theme.css` に `--transition-duration-{fast,normal,slow}` として登録し、`duration-fast` などで使えるようにした。
