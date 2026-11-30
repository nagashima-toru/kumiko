---
'@kumiko-ds/tokens': patch
---

グラフ用の色（`color-data-*`）を足した。

- 分類（系列）の 8 色 `color-data-categorical-1`〜`8`。白地・canvas の上で 3:1 以上。隣り合う番号どうしと 1〜3 番の全組は、色覚の違い（P 型・D 型・T 型）があっても見分けられる順
- 量の段階 `color-data-sequential-1`〜`5`（青の淡→濃）
- 差の段階 `color-data-diverging-low-2`・`low-1`・`mid`・`high-1`・`high-2`（青・灰・赤）
- primitive に、Tailwind v4 の amber・green・teal・violet・pink の 600、blue の 100・300・900、red の 300、orange の 800 を足した
