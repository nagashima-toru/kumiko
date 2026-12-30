---
'@kumiko-ds/react': patch
---

- `components.json`: `DialogTrigger`・`DialogClose`・`DialogContent` に `element` を出し、渡せる HTML の props が分かるようにしました。`TableHeaderCell` の `scope` と `TextArea` の `rows` の既定値も出ます
- テンプレートの一覧: エラーの間は一括操作の帯を出さず、絞り込んだ担当の書類が無くなっても、担当の表示と条件がずれないようにしました
- テンプレートの入力フォーム: 送り直すと前の失敗の文を消し、保存中は欄を変えられないようにしました
- `Table` の README に、選んだ行の文字の色と、操作の列の固定の仕方を書きました
