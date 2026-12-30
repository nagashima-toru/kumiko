# @kumiko-ds/react

## 0.0.2

### Patch Changes

- 1ae546d: 部品と props の一覧 `@kumiko-ds/react/components.json` を足しました。エージェントやスクリプトが、入れた版の部品の名前・説明・props（型・必須・既定値）を引けます。
- 0a36662: 中で使う `@radix-ui/react-slot` を 1.5.5 に上げました。
- e6d8075: `Combobox` の中で使う `downshift` を 9.7.5 に上げました。
- 6ba3f13: 中で使う Radix（dialog 1.3.8・dropdown-menu 2.3.3・popover 1.5.1・slot 1.5.6）を上げました。
- 0026abd: `Dialog` の中で `Combobox` の候補や `DateField` のカレンダーを開いたまま覆いを押すと、`Dialog` ごと閉じていたのを直しました。候補やカレンダーだけが閉じ、もう一度押すと `Dialog` が閉じます。
- 0a6119d: 操作をまとめるメニューの部品 `Menu`（`MenuTrigger`・`MenuContent`・`MenuItem`・`MenuSeparator`）を足しました。メニューの項目から開いた `Dialog` を閉じると、フォーカスがメニューのボタンに戻ります。中で使う Radix の版を固定し、`Dialog` の中で Esc が両方を閉じることがないようにしました。
- 19dd90f: - `components.json`: `DialogTrigger`・`DialogClose`・`DialogContent` に `element` を出し、渡せる HTML の props が分かるようにしました。`TableHeaderCell` の `scope` と `TextArea` の `rows` の既定値も出ます
  - テンプレートの一覧: エラーの間は一括操作の帯を出さず、絞り込んだ担当の書類が無くなっても、担当の表示と条件がずれないようにしました
  - テンプレートの入力フォーム: 送り直すと前の失敗の文を消し、保存中は欄を変えられないようにしました
  - `Table` の README に、選んだ行の文字の色と、操作の列の固定の仕方を書きました
- 91a86de: 表の部品 `Table`（`TableHead`・`TableBody`・`TableRow`・`TableHeaderCell`・`TableCell`）を足しました。並び替えの見出し、選んだ行、数の列、幅が足りないときの横送りに対応しています。
- 96b5c26: 画面のテンプレート（一覧・入力フォーム）を `dist/templates/` に足しました。アプリに写して使います。先頭の行に、どの版の例かが入っています。

## 0.0.1

### Patch Changes

- d059ee0: 最初の公開。ボタン（`Button`）・ダイアログ（`Dialog`）と、入力の部品（`TextField`・`TextArea`・`Select`・`Combobox`・`DateField`・`FileField`・`RadioGroup`・`Checkbox`・`Switch`）が入っています。
