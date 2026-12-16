# @kumiko-ds/lint-config

kumiko デザインシステムの lint の共有設定です。アプリが kumiko の決まりを守れているかを、レビューの前に機械で確かめます。

| 道具      | 規則                        | 見るもの                                              |
| --------- | --------------------------- | ----------------------------------------------------- |
| stylelint | `kumiko/no-primitive-var`   | CSS に書いた primitive の CSS 変数                    |
| ESLint    | `kumiko/no-raw-color-class` | JSX のクラス名に書いた、kumiko のトークンを通らない色 |

使う道具だけを入れてください（`eslint`・`stylelint` はどちらも任意の peer の依存です）。

## stylelint: primitive の CSS 変数の直接参照を検出する

アプリが参照してよいのは semantic のトークンだけです。CSS に primitive の CSS 変数（`--ds-color-blue-600` など）を書くと知らせます。

```sh
npm install -D @kumiko-ds/lint-config stylelint
```

```js
// stylelint.config.js
export default {
  extends: ['@kumiko-ds/lint-config/stylelint'],
};
```

- 規則の名前は `kumiko/no-primitive-var` です
- 宣言の値（`color: var(--ds-color-blue-600)`）に加え、`@apply` などの引数（`@apply bg-[var(--ds-color-blue-600)]`）も見ます
- primitive の名前の一覧は、入れている `@kumiko-ds/tokens` の版のものを使います。トークンが増えても、設定を変える必要はありません
- TSX・JSX のクラス名（`className="bg-[var(--ds-color-blue-600)]"`）は stylelint では読めません。下の ESLint の規則で見ます

規則だけを自分の設定に組み込むときは、プラグインを使います。

```js
import { primitiveNames } from '@kumiko-ds/tokens';
import plugin from '@kumiko-ds/lint-config/stylelint-plugin';

export default {
  plugins: [plugin],
  rules: {
    'kumiko/no-primitive-var': [true, { primitiveNames: [...primitiveNames] }],
  },
};
```

`@kumiko-ds/tokens` と `stylelint`（16〜18）は peer の依存です。アプリで入れてください。

## ESLint: クラス名の生の色を検出する

JSX のクラス名に、kumiko のトークンを通らない色を書くと知らせます。`theme-strict.css` に替えると Tailwind の既定の色のクラスは黙って作られなくなるので、替える前に残っていないかを確かめ、替えた後の書き戻りも防ぎます。

```sh
npm install -D @kumiko-ds/lint-config eslint
```

```js
// eslint.config.js（JSX・TSX を読むパーサーの設定は、今までどおりアプリで行う）
import kumiko from '@kumiko-ds/lint-config/eslint';

export default [
  // ...アプリの設定
  ...kumiko,
];
```

規則の名前は `kumiko/no-raw-color-class` です。

| 知らせるもの                      | 例                                                                                  |
| --------------------------------- | ----------------------------------------------------------------------------------- |
| Tailwind の既定の色               | `bg-gray-500`・`text-white`・`hover:border-red-200`・`bg-black/50`                  |
| 任意値の色                        | `bg-[#2563eb]`・`text-[rgb(0_0_0)]`・`bg-[red]`・`[color:#fff]`                     |
| 任意値の Tailwind の色の CSS 変数 | `bg-[var(--color-gray-500)]`・`bg-(--color-red-500)`（`theme-strict.css` で消える） |
| 任意値の primitive の CSS 変数    | `bg-[var(--ds-color-blue-600)]`・`bg-(--ds-color-blue-600)`                         |

- kumiko の semantic（`bg-surface-default`）、アプリ独自の色（`bg-app-grade-a`）、`transparent`・`current`・`inherit`、色ではない指定（`text-sm`・`border-2`）は通します
- 見る場所は、`className`・`class` 属性と、`clsx`・`cn`・`cx`・`classnames`・`twMerge`・`twJoin`・`cva`・`tv` の引数です（文字列・テンプレート文字列・三項演算子・論理演算子・配列・オブジェクトのキーと値）
- `hover:`・`dark:`・`sm:` などの前置き、`/50` の透明度、`!` も読み解きます
- Tailwind の既定の色でも kumiko の色でもない名前（`bg-primary` など）は検出しません。`theme-strict.css` では作られないので、置き換えのときに確かめてください
- 関数や属性の名前を足すときは、規則の設定に渡します（既定の名前に足されます）

```js
import { primitiveNames } from '@kumiko-ds/tokens';
import plugin from '@kumiko-ds/lint-config/eslint-plugin';

export default [
  {
    plugins: { kumiko: plugin },
    rules: {
      'kumiko/no-raw-color-class': [
        'error',
        {
          primitiveNames: [...primitiveNames],
          callees: ['tw'],
          attributes: ['wrapperClass'],
        },
      ],
    },
  },
];
```

`@kumiko-ds/tokens` と `eslint`（9〜10）は peer の依存です。

ライセンスは MIT です。
