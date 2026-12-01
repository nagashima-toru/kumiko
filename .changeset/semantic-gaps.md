---
'@kumiko-ds/tokens': patch
---

部品に要る semantic の色を足した（#28）。

- `color-status-caution-solid`: 注意（黄）の塗り・アイコン。白い文字は載せない
- `color-action-danger-default`・`-hover`・`-active`: 削除ボタンなど危険な操作の色。白い文字（`text-inverse`）を載せてよい
- `color-action-primary-active`: 主操作を押している間の色

想定する背景（`$extensions.kumiko.on`）を書いたトークンは、すべてコントラストのテストで確かめるようにした。これまで、`action-primary` の色そのものをリンク文字として白地・canvas の上で使うときの比は確かめていなかった（主ボタンの上の白い文字は確かめていた。値は基準を満たしていた）。`status-danger-solid` の説明を「状態の表示の塗り」に絞り、削除ボタンなど操作には `action-danger` を使うと書いた。
