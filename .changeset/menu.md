---
'@kumiko-ds/react': patch
---

操作をまとめるメニューの部品 `Menu`（`MenuTrigger`・`MenuContent`・`MenuItem`・`MenuSeparator`）を足しました。メニューの項目から開いた `Dialog` を閉じると、フォーカスがメニューのボタンに戻ります。中で使う Radix の版を固定し、`Dialog` の中で Esc が両方を閉じることがないようにしました。
