---
'@kumiko-ds/tokens': patch
---

ダイアログ・ドロワーの後ろに敷く覆いの色 `color-overlay-scrim`（黒の 50%）を足した。Tailwind では `bg-overlay-scrim`。`tokens.ts` では透明度つきの色を `#rrggbbaa` で出すようにした（これまでの書き方だと透明度が落ちていた）。`contrastRatio` に透明度つきの hex（`#rrggbbaa` など）を渡したときは、「背景に重ねてから渡す」と分かるエラーを出すようにした。
