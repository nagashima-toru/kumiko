# @kumiko-ds/react

kumiko デザインシステムの React の部品です。色・余白・文字は `@kumiko-ds/tokens` の semantic のトークンだけで作ります。

## 使い方

```sh
npm install --save-prefix='~' @kumiko-ds/react @kumiko-ds/tokens
```

`package.json` に `~0.0.1` の形（0.0.x の更新を受け取る）で入ったことを確かめてください。`--save-prefix` を付けないと `^` になり、その版に固定されます。`@kumiko-ds/tokens`・`react`・`react-dom`（18 か 19）は peer の依存です。版を上げるときも、上のコマンドで `@kumiko-ds/tokens` と一緒に上げてください。

見た目は素の CSS で配ります。アプリの CSS で、トークンの後に `styles.css` を読み込みます。

```css
@import 'tailwindcss'; /* Tailwind CSS v4 を使うアプリだけ */
@import '@kumiko-ds/tokens/tokens.css';
@import '@kumiko-ds/tokens/theme.css'; /* Tailwind CSS v4 を使うアプリだけ。theme-strict.css に替えたアプリはそちら */
@import '@kumiko-ds/tokens/base.css';
@import '@kumiko-ds/react/styles.css';
```

- 部品の見た目は `@layer components` に入っています。Tailwind のクラスや、レイヤーに入れないアプリの CSS が勝ちます
- 部品のクラス名は `ds-` で始まります。アプリのクラス名には使わないでください

## 部品と props を引く

`@kumiko-ds/react/components.json` に、入れた版の部品と props の一覧があります。エージェントやスクリプトは、名前や props を推測せずにここから引いてください。

```sh
# 部品の名前と説明
node -p "require('@kumiko-ds/react/components.json').components.map((c) => c.name + ': ' + c.description).join('\n')"
# 1 つの部品の props
node -p "JSON.stringify(require('@kumiko-ds/react/components.json').components.find((c) => c.name === 'Button'), null, 2)"
```

- `props` は部品が足した props です。型・必須・既定値・説明が入っています
- `element` があれば、その HTML の要素の props も渡せます。`notAccepted` は、そのうち渡せないものです。HTML に元からある props は、部品が既定値か説明を付けたものだけが `props` に出ます（`TextArea` の `rows` など）
- `types` は、props に渡す値の形です（`ComboboxOption` など）
- 使い分けと例は、下の部品ごとの節にあります

## 画面のテンプレート

よくある画面を、部品と[画面の配置の型](../../docs/layout.md)に沿って組んだ例です。Tailwind CSS v4 と `theme.css`（か `theme-strict.css`）を使うアプリ向けです。

| ファイル                      | 画面                                                                     |
| ----------------------------- | ------------------------------------------------------------------------ |
| `dist/templates/ListPage.tsx` | 一覧。絞り込み・並び替え・一括操作・行ごとの操作・読み込み中と空とエラー |
| `dist/templates/FormPage.tsx` | 入力フォーム。入力の確かめ・最初の間違いへの移動・保存中・保存の失敗     |

```sh
cp node_modules/@kumiko-ds/react/dist/templates/ListPage.tsx src/
```

- アプリに写し、項目・文言・渡す関数をアプリのものに替えて使います。import して使うものではありません（予告なく変わります）
- 先頭の行に、どの版の例かが入っています。入れている版と違う版の例は使わず、`node_modules` から写し直してください
- 見本は [Storybook](https://nagashima-toru.github.io/kumiko/) の「テンプレート」にあります

## Button

```tsx
<Button variant="primary" onClick={save}>保存</Button>
<Button variant="danger" size="sm">削除</Button>
<Button asChild><a href="/list">一覧を開く</a></Button>
```

| `variant`           | 使いどころ                       |
| ------------------- | -------------------------------- |
| `primary`           | 主操作。1 つの場所に 1 つまで    |
| `secondary`（既定） | ほかの操作                       |
| `ghost`             | キャンセルなど、目立たせない操作 |
| `danger`            | 削除など、危険な操作             |

- `size` は `md`（既定）です。`sm` は表の中など密な所だけに使います
- `type` の既定は `button` です。form を送信するボタンには `type="submit"` を付けます
- 文字は折り返しません。長い文言を折り返すときは、アプリのクラスで `white-space: normal` にします
- `ghost` は `surface-subtle` の上に置きません。文字の濃さが足りず、ホバーの背景も見えなくなります
- `asChild` を付けると、リンクなど子の要素にボタンの見た目が付きます。`ref` は子に付けます。リンクに `disabled` は効きません。押せないときは、リンクでなく `disabled` の `Button` を出します

## TextField

```tsx
<TextField label="名前" required value={name} onChange={(e) => setName(e.target.value)} />
<TextField label="メール" type="email" hint="お知らせを送ります" error={errors.email} />
```

- `label` は必須です。`labelHidden` は見た目だけを隠し、読み上げには残します。検索など、見れば分かる所だけに使います。`placeholder` は入力すると消えるので、ラベルの代わりにしません
- `hint` は補足です。`surface-subtle` の上では、文字の濃さが足りないので使いません
- `error` はエラーの文です。`error` を渡している間、欄がエラーの見た目になります。正しく入れたかはアプリが確かめ、`error={submitted && !name && '名前を入れてください'}` のように、渡すのをやめると消えます
- 送信して間違いがあったときは、アプリが最初の間違いの欄にフォーカスを移します。エラーの文は、出ただけでは読み上げません。`required` の欄にも自前の `error` を出すなら、`form` に `noValidate` を付けます（付けないと、ブラウザが先に送信を止めます）
- `required` を付けると、ラベルの横に「必須」と出ます。文字は `requiredLabel` で変えられます
- `className` は一番外の要素に、残りの props と `ref` は `input` に渡ります

## TextArea・Select

```tsx
<TextArea label="メモ" rows={5} />
<Select label="担当" required value={team} onChange={(e) => setTeam(e.target.value)}>
  <option value="">選んでください</option>
  <option value="sales">営業</option>
  <option value="dev">開発</option>
</Select>
```

- ラベル・補足・エラー・必須の props は `TextField` と同じです。残りの props と `ref` は `textarea`・`select` に渡ります
- `TextArea` の高さは `rows`（既定は 3）で決めます。使う人は縦に伸ばせます
- `Select` の候補は `option` を子に渡します。「選んでください」は、値が空の `option` で作ります。`required` なら、選ばないまま送信できません
- `Select` は 1 つを選ぶ欄です。`multiple` と `size` は渡せません

## Combobox

```tsx
<Combobox
  label="担当"
  options={[
    { value: 'a1', label: '山田' },
    { value: 'b2', label: '佐藤' },
  ]}
  value={member}
  onValueChange={setMember}
/>
```

- 候補が多く、`Select` では探しにくいときに使います。5 個くらいまでなら `RadioGroup`、それより多くて一目で探せるなら `Select` を使います
- 候補は `options` に全部渡します。絞り込みは `label` に入れた文字を含むかで行い、大文字と小文字、全角と半角は区別しません
- `value` は選んでいる候補の値です。選んでいないときは `null` です。候補に無い文字は決められず、欄を離れると元の選択に戻ります
- 当てはまる候補が無いときの文は `emptyText` で変えられます
- ラベル・補足・エラー・必須の props は `TextField` と同じです。残りの props と `ref` は `input` に渡ります
- `name` を渡すと、フォームで候補の `value` を送ります。フォームのリセットでは選択は戻りません。戻すときは `value` で変えます
- `Dialog` の中でもそのまま使えます。一覧は面の端で切れません。Esc と、覆いを押したときは、一覧だけを閉じます

## DateField

```tsx
<DateField label="開始日" value={date} onValueChange={setDate} min="2026-04-01" />
```

- 直接打つか、右端のボタンでカレンダーから選びます。`2026/1/2`・`2026-01-02`・`20260102` のどの形でも打てます
- `value`・`min`・`max` と、`onValueChange` で受け取る値は、`2026-01-02` の形の文字です。無いときは `null` です。`Date` は時差で日がずれることがあるので使いません
- 値は、打って欄を離れるか Enter を押したときに決まります
- 無い日付や `min`・`max` の外の日付を打つと、文字を残して部品がエラーを出し、値は `null` になります。文は `invalidText` で変えられます。打っている間と誤った日付が残っている間は、アプリの `error` は出しません
- フォームのリセットでは、日付も残した文字も戻りません。日付は `value` で変えます。残した文字は `value` を `null` にしても消えないので、消すときは `key` を変えて作り直します
- `min`・`max` で確かめるのは、使う人が打った日付と選ぶ日付です。アプリが渡した日付や、あとから範囲の外になった日付は、アプリが確かめます
- `weekStartsOn={1}` で、カレンダーが月曜から始まります
- ラベル・補足・エラー・必須の props は `TextField` と同じです。残りの props と `ref` は `input` に渡ります。`name` を渡すと、フォームで `2026-01-02` の形で送ります
- `Dialog` の中でもそのまま使えます。Esc と、覆いを押したときは、カレンダーだけを閉じます

## FileField

```tsx
<FileField
  label="添付"
  hint="10MB まで"
  accept=".pdf"
  onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
/>
```

- ラベル・補足・エラー・必須の props は `TextField` と同じです。残りの props と `ref` は `input` に渡ります
- ボタンの文字と「選んでいない」の表示は、使う人のブラウザの言語で出ます
- `accept` は、選ぶときの目安です。違う種類も選べるので、種類と大きさはアプリが確かめます
- アプリの状態に持つときは、例のように配列に写します。`e.target.files` は、欄を空にすると中身も空になります
- 選んだファイルは `value` では渡せません。取り消すときは、`ref` の `value` を空の文字にします。`onChange` は呼ばれないので、アプリの状態も一緒に空にします

## Checkbox

```tsx
<Checkbox label="お知らせを受け取る" checked={on} onChange={(e) => setOn(e.target.checked)} />
<Checkbox label="すべて選ぶ" labelHidden checked={all} indeterminate={some} onChange={toggleAll} />
```

- `label` は必須です。`labelHidden` は表の行の選択に使います。行が分かる名前（「〇〇を選ぶ」）を付けます
- `indeterminate` は「一部だけ選んでいる」の見た目と読み上げです。値は変わりません
- `required` や `aria-invalid` を渡しても、見た目は変わりません。必須であることは `label` に書き、エラーの文はアプリが近くに出します
- `className` は一番外の要素に、残りの props と `ref` は `input` に渡ります

## RadioGroup

```tsx
<RadioGroup label="通知の頻度" value={freq} onChange={(e) => setFreq(e.target.value)}>
  <Radio value="now" label="すぐに" />
  <Radio value="daily" label="1 日 1 回" />
</RadioGroup>
```

- 2〜5 個くらいの候補から 1 つを選ばせます。候補が多いときは `Select` を使います
- ラベル・補足・エラー・必須の props は `TextField` と同じです。候補は縦に並びます
- 最初から選んでおくときは `value` か `defaultValue` を渡します。`Radio` に `checked` や `name` は渡せません
- フォームで送るときは `name` を渡します。渡さないと、自動で作った名前で送られます
- エラーのときにフォーカスを移す先は、`RadioGroup` でなく最初の `Radio` の `ref` です
- `disabled` は `RadioGroup` に付けるとすべて、`Radio` に付けるとその候補だけを無効にします
- `RadioGroup` の `className`・残りの props・`ref` は一番外の要素に渡ります。`Radio` は、`className` が一番外の要素に、残りの props と `ref` が `input` に渡ります

## Switch

```tsx
<Switch label="通知を受け取る" checked={on} onChange={(e) => setOn(e.target.checked)} />
```

- 押すとすぐに効く設定のオン・オフに使います。保存ボタンで決まる選択や同意には `Checkbox` を使います
- `label` は必須です。何の設定かを書き、オン・オフで文字を変えません。今の状態は読み上げが伝えます
- `labelHidden` は見た目だけを隠し、読み上げには残します。何の設定かが、見れば分かる所だけに使います
- 保存に失敗したときは、アプリが `checked` を元に戻し、失敗したことを伝えます
- `className` は一番外の要素に、残りの props と `ref` は `input` に渡ります。`type` と `role` は渡せません

## Table

```tsx
<Table label="書類">
  <TableHead>
    <TableRow>
      <TableHeaderCell sort={order} onSort={toggleOrder}>
        名前
      </TableHeaderCell>
      <TableHeaderCell numeric>枚数</TableHeaderCell>
    </TableRow>
  </TableHead>
  <TableBody>
    {files.map((file) => (
      <TableRow key={file.id} selected={selected.includes(file.id)}>
        <TableHeaderCell scope="row">{file.name}</TableHeaderCell>
        <TableCell numeric>{file.pages}</TableCell>
      </TableRow>
    ))}
  </TableBody>
</Table>
```

- 同じ項目を持つものを、行と列で見比べるときに使います。画面の配置のためには使いません
- `label` は表の名前で、必須です。読み上げに使い、画面には出しません
- 行を表す列（名前など）は、`scope="row"` を付けた `TableHeaderCell` にします
- 数の列は、見出しとセルの両方に `numeric` を付けます
- `onSort` を渡すと、見出しがボタンになります。行の並び替えはアプリが行い、今の並び順を `sort`（`ascending` か `descending`）で渡します。並び替えに使っていない列には `sort` を渡しません
- `selected` は背景の色だけを変えます。選択は、行の中の `Checkbox`（`labelHidden`）で伝えます。選んだ行の文字の色は、`text-primary` か `action-selected-text` だけにします（ほかの色は、この背景の上で基準に届かないことがあります）。`ghost` のボタンも置きません
- 幅が足りないときは、表だけを横に送れます。列の見出しと数は折り返しません。ほかに折り返したくないセルは、アプリのクラスで `white-space: nowrap` にします
- 操作の列を右端に固定する props はありません。固定するときは、アプリのクラスで行います（`position: sticky; right: 0` と、下が透けないように行と同じ背景）。例はテンプレートの `ListPage.tsx` にあります
- 空のときの文は、`TableBody` に `colSpan` を付けた `TableCell` を 1 つ置いて出します
- `Table` の `className` は一番外の要素に、残りの props と `ref` は `table` に渡ります。ほかの部品は、同じ役割の要素（`tr`・`th`・`td` など）にすべて渡ります

## Menu

```tsx
<Menu>
  <MenuTrigger asChild>
    <Button size="sm" aria-label={`${file.name}のその他の操作`}>
      …
    </Button>
  </MenuTrigger>
  <MenuContent align="end">
    <MenuItem onSelect={copy}>複製</MenuItem>
    <MenuItem disabled>移動</MenuItem>
    <MenuItem asChild>
      <a href="/history">履歴を見る</a>
    </MenuItem>
    <MenuSeparator />
    <MenuItem danger onSelect={() => setConfirming(true)}>
      削除
    </MenuItem>
  </MenuContent>
</Menu>
```

- 並べきれない操作を「その他」にまとめるときに使います。2 つまでなら、ボタンをそのまま並べます。値を選ばせるときは `Select` を、設定のオン・オフには `Switch` を使います
- メニューの名前は、`MenuTrigger` のボタンの名前になります。「…」だけのボタンには、何の操作かが分かる `aria-label` を付けます
- 押したときのことは `onSelect` に書きます。クリックでも Enter・Space でも呼ばれ、メニューは閉じます。閉じたくないときは `event.preventDefault()` を呼びます
- `danger` は危険な操作の色にします。色だけで伝えないよう「削除」などの文言にし、`MenuSeparator` で分けて最後に置き、確かめの `Dialog` を挟みます。`Dialog` は `Menu` の外に置き、`open` で開きます。閉じると、フォーカスはメニューを開いたボタンに戻ります
- `align` はボタンのどちらの端にそろえるかです（`start`（既定）・`center`・`end`）。画面に収まらないときは、自動でずれます
- `Dialog` の中でもそのまま使えます。Esc と、覆いを押したときは、メニューだけを閉じます
- 無効にしたリンクの項目は、押しても移動しません
- 入れ子のメニュー、チェックの付く項目はありません

## Dialog

```tsx
<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent title="項目を追加" description="補足の 1 行" size="sm">
    <form onSubmit={save}>
      <DialogBody>…中身…</DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">キャンセル</Button>
        </DialogClose>
        <Button type="submit" variant="primary">
          追加
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
```

- 開閉は `open` と `onOpenChange` でアプリが持ちます。`DialogTrigger` を `Dialog` の中に置けば、状態を持たずに開けます
- `title` は必須です。`size` は幅の上限で、`sm`・`md`（既定）・`lg` です。`closeLabel` は右上の閉じるボタンの読み上げの名前です（既定は「閉じる」）
- 長くなりうる中身は `DialogBody` に、ボタンは `DialogFooter` に入れます。画面に収まらないとき、見出しとボタンを残して中身だけを送れます。`DialogBody` を使わないときと、画面の高さが 30rem 以下のときは、面ごと送ります
- `DialogFooter` のボタンは右寄せです。主操作は最後に書いて、一番右に置きます
- 開くと右上の閉じるボタンにフォーカスが移ります。入力欄から始めたいときは、その欄に `autoFocus` を付けます
- 中に重ねて出す一覧（入力の候補など）は、`DialogBody` に入れると端で切れることがあります。`DialogBody` の外でも、面からはみ出す分は切れます。切れるときは、一覧を `body` の直下に出します（portal）
- 自前の部品が Esc を使うとき（候補の一覧を閉じるなど。`Combobox` では要りません）、`stopPropagation` ではダイアログが閉じるのを止められません。`DialogContent` に `onEscapeKeyDown={(event) => listOpen && event.preventDefault()}` のように渡して止めます

ライセンスは MIT です。
