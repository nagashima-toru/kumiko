# アプリへの取り込み方

kumiko は特定のアプリ向けではなく、複数のアプリで共通に使うデザインシステムです。このページでは、Tailwind CSS v4 を使うアプリが kumiko を取り込む手順と、アプリ独自の色を足すときの決まりを書きます。画面の部品の並べ方（見出しの操作・一覧のツールバー・一括操作など）は [画面の配置の型](./layout.md) にあります。

## 読み込むファイル

| ファイル                             | 役割                                                                          | 必須          |
| ------------------------------------ | ----------------------------------------------------------------------------- | ------------- |
| `@kumiko-ds/tokens/tokens.css`       | CSS 変数（`--ds-*`）。dark は `[data-theme="dark"]` で上書き                  | 必須          |
| `@kumiko-ds/tokens/theme.css`        | semantic を Tailwind に登録（`bg-surface-default` など）。Tailwind の色は残す | どちらか 1 つ |
| `@kumiko-ds/tokens/theme-strict.css` | theme.css と同じ登録に加え、Tailwind の色（`gray-500`・`white` など）を消す   | どちらか 1 つ |
| `@kumiko-ds/tokens/base.css`         | 要素の既定（境界線の色・文字色・背景・フォーカスの隙間の色・`color-scheme`）  | 推奨          |

```css
@import 'tailwindcss';
@import '@kumiko-ds/tokens/tokens.css';
@import '@kumiko-ds/tokens/theme.css'; /* 置き換えが済んだら theme-strict.css に替える */
@import '@kumiko-ds/tokens/base.css';

/* アプリ独自の色は kumiko の後に書く（下の「アプリ独自の色」） */
@theme inline {
  --color-app-grade-a: var(--app-grade-a);
}
```

## 段階的な移り方

Tailwind の既定の色（`text-gray-500` など）をたくさん使うアプリでも、一度に置き換えなくて済むようにしています。

1. **theme.css で取り込む**: Tailwind の色はそのまま効くので、画面は崩れません。kumiko の semantic（`text-text-primary`・`bg-surface-default` など）も使えるようになります
2. **base.css を足す**: 既定の見た目が変わります（下の「base.css がすること」）。色を指定しない `border` や、`html` の文字色・背景に頼っている所を見直します
3. **少しずつ置き換える**: 下の移行表を見て、Tailwind の色を semantic かアプリ独自の色に替えます
4. **theme-strict.css に替える**: 置き換えが済んだら strict にします。Tailwind の色を書くとクラスが生成されなくなるので、生の色の書き戻りを防げます。消えるのは `white`・`black` を含む Tailwind の色すべてです（`bg-black/50` のような覆いの背景も消えます。エラーにはならず、クラスが作られないだけです）。残るのは `transparent`・`current`・`inherit` だけです。覆いは `bg-overlay-scrim` に、そのほか kumiko に無い色はアプリ独自の色に替えてから strict にします

余白（`p-4` など）・大きさ（`w-14`・`max-w-7xl` など）・画面幅（`sm:` など）は Tailwind の基準のままです。kumiko は Tailwind の `--spacing` を変えません。

## 部品を使う

React のアプリは、`@kumiko-ds/react` の部品（ボタン・メニュー・ダイアログ・表・入力の部品）を使えます。React は 18 か 19 が要ります。

```sh
npm install --save-prefix='~' @kumiko-ds/react @kumiko-ds/tokens
```

`styles.css` を、`base.css` の後に読み込みます。

```css
@import 'tailwindcss'; /* Tailwind CSS v4 を使うアプリだけ */
@import '@kumiko-ds/tokens/tokens.css';
@import '@kumiko-ds/tokens/theme.css'; /* Tailwind CSS v4 を使うアプリだけ。theme-strict.css に替えたアプリはそちら */
@import '@kumiko-ds/tokens/base.css';
@import '@kumiko-ds/react/styles.css';
```

- 部品の見た目は `@layer components` に入っています。Tailwind のクラスや、レイヤーに入れないアプリの CSS が勝ちます
- 部品のクラス名は `ds-` で始まります。アプリのクラス名には使わず、`ds-` のクラスに見た目を上書きする CSS も書きません（予告なく変わります）
- 部品とトークンは、版を上げるときも上のコマンドで一緒に上げます。部品は、公開したときのトークンの版より前では動かないことがあります
- 部品ごとの使い方と props は [部品の README](../packages/react/README.md) に（アプリの中では、入れた版と合う `node_modules/@kumiko-ds/react/README.md` を読みます）、見本は [Storybook](https://nagashima-toru.github.io/kumiko/) の「部品」にあります

## lint で決まりを確かめる

アプリが参照してよいのは semantic のトークンだけです。CSS に primitive の CSS 変数（`--ds-color-blue-600` など）を書いていないかを、stylelint の共有設定 `@kumiko-ds/lint-config` で確かめます（`pnpm add -D` には使う道具だけを入れます。ESLint の規則も使うなら `eslint` も）。置き換えを始める前（上の 1 の時点）から入れておくと、置き換えの途中で primitive が紛れ込むのを防げます。

```sh
pnpm add -D @kumiko-ds/lint-config stylelint
```

```js
// stylelint.config.js
export default {
  extends: ['@kumiko-ds/lint-config/stylelint'],
};
```

- 宣言の値（`color: var(--ds-color-blue-600)`）と、`@apply` などの引数（`@apply bg-[var(--ds-color-blue-600)]`）を見ます
- primitive の名前の一覧は、入れている `@kumiko-ds/tokens` の版のものを使います。トークンが増えても設定は変えません
- TSX・JSX のクラス名の中（`className="bg-[var(--ds-color-blue-600)]"`）は stylelint では見られないので、下の ESLint の規則で見ます

JSX のクラス名は、ESLint の共有設定で確かめます。Tailwind の既定の色（`bg-gray-500`・`text-white` など）・任意値の色（`bg-[#2563eb]`）・任意値の primitive を知らせます。`theme-strict.css` に替える（上の 4）前に入れて、残りを無くしてから替えます。替えた後も外さず、書き戻りを防ぎます。

```js
// eslint.config.js
import kumiko from '@kumiko-ds/lint-config/eslint';

export default [
  // ...アプリの設定（JSX・TSX のパーサーなど）
  ...kumiko,
];
```

- 詳しくは [@kumiko-ds/lint-config の README](../packages/lint-config/README.md)

## base.css がすること

- 境界線の既定色を `border-default` にする（Tailwind v4 の既定は文字色と同じ currentColor）
- `html` の文字色を `text-primary`、背景を `surface-canvas` にする
- フォーカスの輪と部品の隙間（`ring-offset`）の色を `surface-default` にする（Tailwind の既定は白で、dark で白い隙間が出る）。`surface-canvas` や `surface-subtle` の上では `ring-offset-surface-canvas` などで上書きします

すべて `@layer base` に入っているので、アプリのユーティリティや CSS の指定が勝ちます。ただし既定の見た目は変わります。とくに色を指定しない `border` は、文字色の濃い線から `border-default` の薄い線になります。

- `color-scheme`（フォームの部品やスクロールバーの明暗）を、`:root` で `light`、`[data-theme="dark"]` で `dark` にする

## dark テーマ

`html` に `data-theme="dark"` を付けると、semantic の色が dark の値に替わります。`bg-surface-default` などのクラスはそのままで追従するので、色ごとに `dark:` を書く必要はありません。

```html
<html data-theme="dark"></html>
```

- **切り替えはアプリが決めます**。kumiko は `prefers-color-scheme` を見ません（OS の設定に合わせるか、利用者が選べるようにするかはアプリによるため）。OS に合わせるなら、アプリが `matchMedia('(prefers-color-scheme: dark)')` を見て `data-theme` を付け外しします。表示の前に付けないと一瞬 light で描かれるので、`<head>` の中で付けます

  ```html
  <script>
    // 利用者が選んだテーマ（例: localStorage の 'theme'）があればそれを、無ければ OS の設定を使う
    const saved = localStorage.getItem('theme');
    const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    if (dark) document.documentElement.dataset.theme = 'dark';
  </script>
  ```

- **Tailwind の `dark:` を使う所があるなら、kumiko と同じ条件にそろえます**。Tailwind の既定の `dark:` は OS の設定を見るので、`data-theme` とずれます

  ```css
  @custom-variant dark (&:where([data-theme='dark'], [data-theme='dark'] *));
  ```

- **一部の要素だけ dark にもできます**（その要素に `data-theme="dark"` を付ける）。ただし次の点に気をつけます
  - `base.css` の文字色・背景は `html` にしか付かないので、その要素には `bg-surface-canvas text-text-primary` などを自分で付けます
  - `color-scheme` も一緒に替わるのは `base.css` を読み込んでいるときだけです
  - 逆に、dark の中の一部だけを light にすること（`data-theme="light"`）はできません
- **覆い（`overlay-scrim`）の上のダイアログには、どちらのテーマでも面の縁に `border-control` の線を付けます**（`border border-control`）。dark では面と覆いの明るさが近く、面だけでは縁の 3:1（WCAG 1.4.11）に届かないため線で見せます。light は面だけでも届きますが、テーマで書き分けずに済むよう、同じ線を付けます
- **影（`shadow-*`）は dark で濃い影に替わります**（形は同じで、不透明度を上げています）。それでも暗い背景では弱く見えるので、浮いた面をはっきり見せたいときは線（`border-default` など）も併せて使います
- **JS で値が要るとき**（グラフ・画像の書き出し）は、`tokens.ts` の `tokenValue(name, 'dark')` か `darkTokens` を使います。`tokens` は light の値です
- **アプリ独自の色（`--color-app-*`）も dark の値を決めます**。`[data-theme="dark"]` で `--app-*` を上書きし、dark の背景（`surface-default`・`surface-canvas`）でも `contrastRatio(tokenValue('color-surface-default', 'dark'), …)` などで基準を確かめます

## 重なりの順（z-index）

重なりの順は、部品の種類ではなく役割で 2 つに分けます。

| トークン          | Tailwind のクラス | 使う所                                                                              |
| ----------------- | ----------------- | ----------------------------------------------------------------------------------- |
| `z-index-sticky`  | `z-sticky`        | 画面の中で貼り付ける要素（上端の帯・表の見出しなど）                                |
| `z-index-overlay` | `z-overlay`       | `body` の直下に出す手前の面すべて（ダイアログ・メニュー・ポップオーバー、その覆い） |

- **手前の面は、種類によらず `overlay` を使います**。値が同じなら、あとから開いたものが手前に出ます。「メニューはダイアログより下」のように分けると、ダイアログの中で開いたメニューがダイアログの下に隠れます
- **手前の面は、開いたときに `body` の最後へ足し、閉じたら外します**。はじめから `body` に置いて表示だけを切り替えると、あとから開いたダイアログの下に隠れます。通知のように置いたままにする面の段階は、まだ決めていません
- **帯の下の中身にも貼り付ける要素（表の見出しなど）があるときは、中身を囲む要素に `isolation: isolate`（Tailwind では `isolate`）を付けます**。どちらも `sticky` で値が同じなので、付けないと、あとに書いた表の見出しが帯の上に出ることがあります
- kumiko の部品には `overlay` が付いています。アプリが作る手前の面も `body` の直下に出し（React なら `createPortal`）、`overlay` を付けます
- `z-10` などの Tailwind の数字のクラスもそのまま使えますが、`overlay`（50）より大きい値を付けると、ダイアログの上に出てしまいます
- 大きい `z-index` がすぐに直せないときは、アプリの根の要素（`<div id="root">` など）に `isolation: isolate`（Tailwind では `isolate`）を付けます。中の `z-index` が外に影響しなくなるので、`body` の直下に出す面が必ず手前に出ます

## kumiko で対応するか、アプリで対応するか

足りないもの（色・トークン・部品・決まり）に気づいたときの判断の基準です。この節が正本です。

**基準は「どのアプリでも必要になるか」です。**

| 対応する所   | 当てはまるもの                                                                                                        | どうするか                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **アプリ**   | そのアプリ固有の意味を持つもの（業務上の区分・状態など）。そのアプリしか使っていないもの                              | アプリの中で作る。色は `--color-app-*`（用途の名前）でアプリの `@theme` に定義する（下の「アプリ独自の色」）。これはつなぎではなく、正式な置き場所です |
| **kumiko**   | (a) kumiko の誤り・不具合（移行表や文書の誤り・抜け、`contrastRatio` などの不具合）。(b) アプリに依らず要る汎用のもの | kumiko の Issue にする                                                                                                                                 |
| **迷うもの** | どちらとも言い切れないもの                                                                                            | アプリで対応して進め、「どのアプリでも要ると考える理由」を添えて kumiko の Issue で提案する。kumiko に入れるかはオーナーが決める                       |

- **2 つ目のアプリで同じものが要ったら、kumiko に移す。** 移したら、各アプリでアプリ側の定義を消す PR を出す
- 1 つのアプリで足りないものを、そのまま kumiko に足さない。まずアプリの中に作る

## アプリ独自の色

区分・等級など、そのアプリにしかない意味の色は、アプリの側で定義します。kumiko には入れません。グラフの系列や量の濃淡は、まず kumiko の「グラフの色」を使います。

- **kumiko の読み込みより後の `@theme` に書く**。theme-strict.css の `--color-*: initial` より前に書くと消えます
- **別の CSS 変数を参照するときは `@theme inline` にする**。inline でないと、ユーティリティが `:root` で決まった値を使うので、`[data-theme="dark"]` などで一部の要素だけ変数を上書きしても効きません（kumiko 自身も inline にしています）
- **名前は `--color-app-*` にする**（例 `--color-app-grade-a` → `bg-app-grade-a`）。kumiko の semantic（`text-*`・`surface-*`・`border-*`・`action-*`・`status-*`）と被らないようにするためです。kumiko は `app-` で始まる名前を使いません
- **用途の名前にする**（`app-grade-a`。`app-orange` にしない）
- **基準を確かめる**: 文字は 4.5:1（本文は 7:1）、意味を伝えるアイコン・線は 3:1 以上。`@kumiko-ds/tokens` の `contrastRatio` で確かめられます

```ts
import { contrastRatio, tokens } from '@kumiko-ds/tokens';

contrastRatio('#9a3412', tokens['color-surface-default']) >= 4.5; // 文字として使えるか
```

`contrastRatio` が受け付けるのは不透明の hex（`#rgb`・`#rrggbb`）だけです。oklch や透明度つきの色は、hex（不透明）に変換してから測ります。それ以外はエラーになります。

- 色だけで区別しない（WCAG 1.4.1）。区分を色で分けるときは、文字やアイコンも添えます
- 2 つ目のアプリで同じ意味の色が要るようになったら、kumiko に semantic として足すことを Issue で提案してください（上の「kumiko で対応するか、アプリで対応するか」）

## 移行表（Tailwind の既定の色 → kumiko）

Tailwind の既定パレットを使ってきたアプリ向けの目安です。用途で選んでください（同じ `gray-500` でも、本文なら `text-secondary` にします）。表の Tailwind の色は light テーマの値です。kumiko のトークンは dark テーマで値が替わります。

| Tailwind の色                                                                     | kumiko                                                                                          | 注意                                                                                                                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text-gray-900`                                                                   | `text-text-primary`                                                                             |                                                                                                                                                                                                                                                                                                         |
| `text-gray-800`                                                                   | `text-text-primary`                                                                             | 見出しも本文も `text-primary`。少し弱めたいなら `text-text-strong`                                                                                                                                                                                                                                      |
| `text-gray-700`                                                                   | `text-text-strong`                                                                              | `surface-subtle` の上の本文はこれ以上の濃さ                                                                                                                                                                                                                                                             |
| `text-gray-600`                                                                   | `text-text-secondary`                                                                           |                                                                                                                                                                                                                                                                                                         |
| `text-gray-500`                                                                   | 本文なら `text-text-secondary`、注釈なら `text-text-muted`                                      | gray-500 は本文の 7:1 に届かない                                                                                                                                                                                                                                                                        |
| `text-gray-400`                                                                   | `text-text-disabled`                                                                            | 無効の部品と飾りだけ                                                                                                                                                                                                                                                                                    |
| `text-white`（濃い塗りの上）                                                      | `text-text-inverse`                                                                             |                                                                                                                                                                                                                                                                                                         |
| `bg-gray-50`                                                                      | `bg-surface-canvas`                                                                             |                                                                                                                                                                                                                                                                                                         |
| `bg-white`                                                                        | `bg-surface-default`                                                                            |                                                                                                                                                                                                                                                                                                         |
| `bg-gray-100`                                                                     | `bg-surface-subtle`                                                                             |                                                                                                                                                                                                                                                                                                         |
| `border-gray-50`・`border-gray-100`                                               | `border-border-subtle`                                                                          | 淡い飾りの線。主に `surface-default` の上で使う。`surface-subtle` の上では背景と同じ色になり見えないので、行の hover や縞模様に `surface-subtle` を使う表では `border-border-default` を使う                                                                                                            |
| `border-gray-200`                                                                 | `border-border-default`（base.css で既定）                                                      |                                                                                                                                                                                                                                                                                                         |
| `border-gray-300`                                                                 | `border-border-strong`                                                                          | 飾りの線だけ。入力欄など部品の境界は `border-border-control`                                                                                                                                                                                                                                            |
| `bg-blue-600`・`text-blue-600`                                                    | `*-action-primary-default`                                                                      |                                                                                                                                                                                                                                                                                                         |
| `bg-blue-700`（ホバー）                                                           | `*-action-primary-hover`                                                                        |                                                                                                                                                                                                                                                                                                         |
| `bg-blue-800`（押している間）                                                     | `*-action-primary-active`                                                                       |                                                                                                                                                                                                                                                                                                         |
| `text-blue-700`・`bg-blue-100`（選択中のタブ・絞り込み・トグル）                  | `text-action-selected-text`・`bg-action-selected-bg`                                            | 主操作の色（`action-primary-*`）は使わない。選択中を色だけで示さず、`aria-pressed`・`aria-selected` と、`action-selected-text` の色の下線・印を添える。塗りの上の文字は `action-selected-text` か `text-primary` だけ（`text-muted` は届かない）。フォーカスの輪は `ring-offset` を付けて塗りの外に描く |
| `bg-black/50`（ダイアログの後ろの覆い）                                           | `bg-overlay-scrim`                                                                              | 覆いの上に文字を直接置かない。不透明度の修飾子（`/80` など）を付けない（薄くすると手前の面の縁が 3:1 を割る。濃さを変えたいときは kumiko にトークンを足す）                                                                                                                                             |
| `ring-blue-500`                                                                   | `ring-action-focus-ring`                                                                        | 太さは 2px 以上（`ring-2`）                                                                                                                                                                                                                                                                             |
| `text-emerald-700`・`bg-emerald-50`・`bg-emerald-600`                             | `status-success-text`・`-bg`・`-solid`                                                          | solid の上に白い文字は載せない                                                                                                                                                                                                                                                                          |
| `text-yellow-700`・`bg-yellow-50`・注意のアイコンの塗り                           | `status-caution-text`・`-bg`・`-solid`                                                          | solid はアイコン・線用で、白い文字は載せない                                                                                                                                                                                                                                                            |
| `text-orange-700`・`bg-orange-100`・`bg-orange-500`                               | `status-warning-text`・`-bg`・`-solid`                                                          | solid は orange-600 相当（orange-500 はアイコンの 3:1 に届かない）                                                                                                                                                                                                                                      |
| `text-red-600`・`text-red-700`                                                    | `status-danger-text`                                                                            | red-50 の背景の上で red-600 は 4.5:1 に届かない                                                                                                                                                                                                                                                         |
| `bg-red-50`・`border-red-200`・状態の表示（バッジなど）の `bg-red-600`            | `status-danger-bg`・`-border`・`-solid`                                                         | 白い文字を載せてよい solid は danger だけ。ボタンなど操作には下の action-danger を使う                                                                                                                                                                                                                  |
| `bg-red-600`・`hover:bg-red-700`（削除ボタンなど操作）                            | `bg-action-danger-default`・`hover:bg-action-danger-hover`・`active:bg-action-danger-active`    | 状態の表示ではなく操作には action-danger を使う。白い文字（`text-text-inverse`）を載せてよい                                                                                                                                                                                                            |
| `border-emerald-200`・`border-yellow-200`・`border-orange-200`・`border-blue-200` | `status-success-border`・`status-caution-border`・`status-warning-border`・`status-info-border` | 背景の縁の飾りの線                                                                                                                                                                                                                                                                                      |
| `text-blue-800`・`bg-blue-50`                                                     | `status-info-text`・`-bg`                                                                       |                                                                                                                                                                                                                                                                                                         |

グラフの系列・量・差の色は、下の「グラフの色」を使います。表に無い色（区分・等級など）は「アプリ独自の色」で定義します。JS で hex が要る場合（グラフ・画像・PDF の書き出し）は `tokens` の値を使います。値は Tailwind v4 の oklch を hex に丸めたもので、Tailwind v3 の hex（`#6b7280` など）とはわずかに違います。

## グラフの色

グラフ用に、3 種類の色を用意しています。Tailwind では `bg-data-categorical-1`・`stroke-data-categorical-1`・`fill-data-sequential-3` のように使えます。JS（グラフの描画・画像や PDF の書き出し）では `tokens['color-data-categorical-1']` で hex を取れます。

| 種類             | トークン                                      | 使いどころ                                                        |
| ---------------- | --------------------------------------------- | ----------------------------------------------------------------- |
| 分類（系列）     | `color-data-categorical-1`〜`8`               | 折れ線・棒・積み上げの系列。どれが何かを示す                      |
| 量の段階（順序） | `color-data-sequential-1`〜`5`（青の淡→濃）   | ヒートマップ・段階図など、量の大小                                |
| 差の段階（発散） | `color-data-diverging-low-2`〜`mid`〜`high-2` | 基準（0・平均・前年）からの差。低い側は青、高い側は赤、真ん中は灰 |

決まり:

- **分類の色は 1 番から順に割り当てる**。値の大小で並べ替えません。絞り込みで系列が減っても、残った系列の色は変えません（色は系列に付き、順位に付きません）。このとき間が抜けて、ふだん隣り合わない番号どうしが並ぶことがあります（例: 7 番が消えて 6 番の赤と 8 番の緑が並ぶ）。見分けやすさを保証するのは隣り合う番号どうしと 1〜3 番の全組だけなので、凡例と系列名のラベルで補います
- **8 系列を超えたら「その他」にまとめるか、グラフを分ける**。9 色目を作りません
- **散布図など、どの 2 色も隣り合いうるグラフは 3 系列まで**（1〜3 番はどの組も見分けられることを確かめています）
- **グラフは `surface-default` か `surface-canvas` の上に置く**。`surface-subtle` の上では 3:1 に届かない色があります
- **1 番は主操作（リンク・主ボタン）と同じ系統の青**。グラフの中に押せる要素を置くときは、形や文言で区別します
- **凡例か系列名のラベルを必ず添える**（WCAG 1.4.1）。数値やラベルの文字は系列の色でなく、`text-*` の色で書きます
- **量の 1・2 番と、差の low-1・mid・high-1 は背景に対して 3:1 に届かない**ので、値を数字のラベル・表・凡例の目盛りでも示します（WCAG 1.4.11）
- **差の色の良し悪しはアプリが決める**（高い＝良いとは限りません）。色だけで良し悪しを伝えません
- **状態を表す系列（エラー率・合否など）には状態の色（`status-*`）を使う**。1 つのグラフで分類の色と状態の色を混ぜません。分類の色の多く（赤・桃・茶・琥珀・青緑・緑）は状態の色と近く、並べると「エラー」「成功」と取り違えるためです

確かめていること（テスト。light と dark の両方）: 分類の色は surface-default・canvas の上で 3:1 以上（WCAG 1.4.11）。隣り合う番号どうしと 1〜3 番の全組は、色覚の違い（P 型・D 型・T 型）のシミュレーション（Machado ら 2009、線形 RGB）でも見分けられる差（OKLab の距離 ×100 で 8 以上、通常の見え方で 15 以上）がある。どの 2 色も、通常の見え方で 10 以上の差がある。量の 3〜5 番は surface-default・canvas で 3:1 以上。量の段階は番号順に背景から離れる（light では暗く、dark では明るく）。差の段階は両側の明るさがそろう。

dark の分類の色は、同じ色相の中から dark の背景で同じ確かめを満たす段階を選んでいるので、light と段階（明るさ）が違います。系列の並び（1 番は青、2 番は桃…）は同じです。
