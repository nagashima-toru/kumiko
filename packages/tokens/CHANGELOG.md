# @kumiko-ds/tokens

## 0.0.10

### Patch Changes

- 24e7ab7: `status-danger-text` を `surface-canvas` と `surface-subtle` の上にも載せてよいことを説明に書き、コントラスト（4.5:1 以上）をテストで守る。値は変えない

## 0.0.9

### Patch Changes

- f24ac6f: ダイアログの幅の上限 `size-dialog-sm`（24rem。短い入力や結果の知らせ）・`size-dialog-md`（28rem。ふつうの入力。既定）・`size-dialog-lg`（56rem。表やグラフなど幅の要る中身）を足す。`theme.css` には登録しない。Tailwind では順に `max-w-sm`・`max-w-md`・`max-w-4xl` が同じ幅（`max-w-lg` は 32rem で別の幅）
- c827169: 重なりの順のトークン `z-index-sticky`（画面の中で貼り付ける要素）と `z-index-overlay`（ダイアログなど `body` の直下に出す手前の面）を足す。Tailwind では `z-sticky`・`z-overlay` で使える。使い分けは「アプリへの取り込み方」の「重なりの順（z-index）」に書いた

## 0.0.8

### Patch Changes

- 21df49e: `primitiveNames`・`semanticNames`（primitive と semantic のトークンの名前の一覧）を出す。アプリ向けの lint の規則が、入れている版と同じ一覧で判定するために使う。アプリはこの一覧の primitive の値を参照しない

## 0.0.7

### Patch Changes

- 027677d: `action-selected-text`・`action-selected-bg` の使い方を補う。選択中の下線・印は `action-selected-text` の色で付ける（WCAG 1.4.11）。`action-selected-bg` の上に載せてよい文字は `action-selected-text` と `text-primary` だけ。`action-selected-text` は `surface-subtle` の上でも 4.5:1 以上をテストで確かめる。フォーカスの輪は塗りの内側に描かず `ring-offset` を付ける

## 0.0.6

### Patch Changes

- d37b542: 選択中の項目（タブ・絞り込み・トグルなど）の色 `color-action-selected-text`・`color-action-selected-bg` を足す。light は文字 blue-700・背景 blue-100、dark は文字 blue-100・背景 blue-900。文字は背景の上と surface-default・canvas の上で 4.5:1 以上。移行表に行を足す

## 0.0.5

### Patch Changes

- fb9a709: `color-border-subtle` を足す。`border-default` より淡い飾りの線（表の中の罫線・項目の間の区切りなど）に使う。light は gray-100、dark は gray-800。移行表に `text-gray-800` と `border-gray-50`・`border-gray-100` の行を足す

## 0.0.4

### Patch Changes

- 61a22c3: dark テーマを入れました。`html` に `data-theme="dark"` を付けると、semantic の色が dark の値に替わります（覆いの `overlay-scrim` は light と同じ）。light の値は変わりません。

  - `tokens.css`: `[data-theme="dark"]` で semantic の色と影を上書きします（影は形が同じで、暗い背景でも見えるよう濃くしています）
  - `base.css`: `color-scheme` を `:root` で `light`、`[data-theme="dark"]` で `dark` にします（フォームの部品・スクロールバーの明暗がテーマに合います）
  - `tokens.ts`: dark で変わる値の `darkTokens` と、テーマを指定して値を得る `tokenValue(name, theme)` を足しました
  - 覆いの上のダイアログには、どちらのテーマでも面の縁に `border-control` の線を付けてください（dark では面と覆いの明るさが近く、面だけでは縁の 3:1 に届かないため。テーマで書き分けずに済むよう、light でも付けます）
  - Tailwind の `dark:` を使うアプリは、`@custom-variant dark (&:where([data-theme='dark'], [data-theme='dark'] *));` で kumiko と同じ条件にそろえてください
  - トークンの説明を、どちらのテーマでも合う書き方にしました（「白い文字」→「反転の文字（text-inverse）」など）

  更新すると見た目が変わりうる点:

  - すでに独自に `data-theme="dark"` を付けているアプリでは、kumiko の色も dark に替わります
  - `base.css` の `:root { color-scheme: light }` は、`<meta name="color-scheme" content="light dark">` より優先されます。OS が dark のときに暗いフォームの部品が出ていたアプリでは、明るい部品になります（kumiko の色が light なので、そろう向きの変化です）

## 0.0.3

### Patch Changes

- 66648bb: 部品に要る semantic の色を足した（#28）。

  - `color-status-caution-solid`: 注意（黄）の塗り・アイコン。白い文字は載せない
  - `color-action-danger-default`・`-hover`・`-active`: 削除ボタンなど危険な操作の色。白い文字（`text-inverse`）を載せてよい
  - `color-action-primary-active`: 主操作を押している間の色

  想定する背景（`$extensions.kumiko.on`）を書いたトークンは、すべてコントラストのテストで確かめるようにした。これまで、`action-primary` の色そのものをリンク文字として白地・canvas の上で使うときの比は確かめていなかった（主ボタンの上の白い文字は確かめていた。値は基準を満たしていた）。`status-danger-solid` の説明を「状態の表示の塗り」に絞り、削除ボタンなど操作には `action-danger` を使うと書いた。

## 0.0.2

### Patch Changes

- 8da5c36: 公開の認証を npm のトークンから Trusted Publishing（OIDC）に切り替えた。パッケージの中身は 0.0.1 と同じ。

## 0.0.1

### Patch Changes

- 2923b7a: グラフ用の色（`color-data-*`）を足した。

  - 分類（系列）の 8 色 `color-data-categorical-1`〜`8`。白地・canvas の上で 3:1 以上。隣り合う番号どうしと 1〜3 番の全組は、色覚の違い（P 型・D 型・T 型）があっても見分けられる順
  - 量の段階 `color-data-sequential-1`〜`5`（青の淡→濃）
  - 差の段階 `color-data-diverging-low-2`・`low-1`・`mid`・`high-1`・`high-2`（青・灰・赤）
  - primitive に、Tailwind v4 の amber・green・teal・violet・pink の 600、blue の 100・300・900、red の 300、orange の 800 を足した

- 64c4ce0: トークンの説明から、手で書いたコントラスト比の実測値（text-secondary・text-disabled・border-control・status-warning-solid・status-danger-text）を外し、基準の値（7:1・4.5:1・3:1）だけで書いた。色を変えると古くなるため。説明に基準の値以外の比を書かないことをテストで確かめる。色の値は変えていない。
- 6fa4f59: 長さを指定しない `transition`・`transition-colors` などの既定の長さ（`--default-transition-duration`）を `theme.css` に登録し、`motion-duration-fast` にした。動きを減らす設定（prefers-reduced-motion: reduce）で 150ms が残らなくなった（WCAG 2.3.3）。success・warning・danger の solid の説明から、白い文字との比の数字を外した（色を変えると古くなるため。比は Storybook が計算して表示し、説明に数字を書かないことをテストで確かめる）。コントラストのテストの名前を中身に合わせた。色の値は変えていない。
- 6915252: 白い文字は status の solid のうち danger-solid だけに載せると明記し、テストを足した（success・warning の塗りは白い文字が 4.5:1 に届かないため、アイコンと線用）。動きを減らす設定（prefers-reduced-motion: reduce）の動きの時間を 0ms から 0.01ms にした（0ms だと transitionend が発火しない）。動きの時間を `theme.css` に `--transition-duration-{fast,normal,slow}` として登録し、`duration-fast` などで使えるようにした。
- cdf1854: 汎用のデザインシステムとして、アプリが段階的に取り込めるようにした。

  - `theme.css` は Tailwind 標準の色を消さないようにした（置き換えの途中でも画面が崩れない）。色を消すのは新しい `theme-strict.css`（置き換えが済んだアプリ用）
  - `base.css` を足した（境界線の既定色・文字色・背景・フォーカスの隙間の色を semantic にする。dark でフォーカスの隙間が白く残らない）
  - `tokens.ts` にコントラスト比の関数 `contrastRatio` を足した（アプリが足した色の確かめ用）
  - トークンの説明から、特定のアプリでの使用回数や「アプリの〜に対応」を外した。Tailwind の色との対応は `docs/adopting.md` の移行表に移した
  - アプリ独自の色の決まり（`--color-app-*`、kumiko の後の `@theme` に書く）を `docs/adopting.md` に書いた

- eece933: トークンの説明（`$description`）から、特定のアプリを思わせる言い回し（「良い判定」「損失」）を汎用の表現にした。フォーカスの輪の説明を、WCAG 2.4.13 の言い回し（フォーカスの有無で同じ画素が 3:1 以上変わる）に合わせた。値は変えていない。
- c9b6dce: ダイアログ・ドロワーの後ろに敷く覆いの色 `color-overlay-scrim`（黒の 50%）を足した。Tailwind では `bg-overlay-scrim`。`tokens.ts` では透明度つきの色を `#rrggbbaa` で出すようにした（これまでの書き方だと透明度が落ちていた）。`contrastRatio` に透明度つきの hex（`#rrggbbaa` など）を渡したときは、「背景に重ねてから渡す」と分かるエラーを出すようにした。
- 648b7bc: フェーズ0: リポジトリの骨組みと、最小のデザイントークン（仮の値）を追加
- 61f06e2: フェーズ1: 最初の適用先アプリの見た目をトークンで表せるようにした。primitive（Tailwind v4 の既定パレットを oklch のまま）、semantic（文字・背景・線・操作・状態の色、書体・サイズ（rem）・太さ・行間、余白、角丸、影、画面幅）を追加。`theme.css` は文字・角丸・影も登録する（画面幅は Tailwind の既定と同じなので登録しない）。`tokens.ts` の色は hex。WCAG 2.2 AA＋選んだ AAA を目標に、文字の色（本文 7:1・それ以外 4.5:1）と非文字の色（3:1）を想定する背景の上でテストで確かめる。フォーカスの枠・押せる大きさ・動きの時間（prefers-reduced-motion で 0）・本文の行間のトークンを追加。
- bf272ea: npm のパッケージに README と LICENSE を同梱し、package.json に homepage と bugs を足した。
