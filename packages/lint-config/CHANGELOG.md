# @kumiko-ds/lint-config

## 0.0.1

### Patch Changes

- 4ef576c: アプリ向けの lint の共有設定を公開する。stylelint の規則 `kumiko/no-primitive-var` が、CSS の宣言の値と `@apply` などの引数に書いた primitive の CSS 変数（`--ds-color-blue-600` など）を検出する。`extends: ['@kumiko-ds/lint-config/stylelint']` で使う。`@kumiko-ds/tokens`（0.0.8 以上）と `stylelint`（16〜18）は peer の依存
