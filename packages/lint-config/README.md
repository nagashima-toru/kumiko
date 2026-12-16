# @kumiko-ds/lint-config

kumiko デザインシステムの lint の共有設定です。アプリが kumiko の決まりを守れているかを、レビューの前に機械で確かめます。

> まだ npm に公開していません（公開の準備中）。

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
- TSX・JSX のクラス名（`className="bg-[var(--ds-color-blue-600)]"`）は stylelint では読めません。ESLint の規則で扱います（準備中）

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

ライセンスは MIT です。
