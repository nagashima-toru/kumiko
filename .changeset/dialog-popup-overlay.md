---
'@kumiko-ds/react': patch
---

`Dialog` の中で `Combobox` の候補や `DateField` のカレンダーを開いたまま覆いを押すと、`Dialog` ごと閉じていたのを直しました。候補やカレンダーだけが閉じ、もう一度押すと `Dialog` が閉じます。
