# @kumiko-ds/lint-config

## 0.0.2

### Patch Changes

- 343ad2c: ESLint の規則 `kumiko/no-raw-color-class` と共有設定 `@kumiko-ds/lint-config/eslint` を足す。JSX のクラス名（`className`・`class` と `clsx`・`cn` などの引数）に書いた Tailwind の既定の色（`bg-gray-500`・`text-white` など）・任意値の色（`bg-[#2563eb]`・`bg-[red]`）・任意値の Tailwind の色の CSS 変数（`bg-[var(--color-gray-500)]`）・任意値の primitive の CSS 変数（`bg-[var(--ds-color-blue-600)]`）を検出する。`eslint`（9〜10）と `stylelint` は任意の peer の依存にした（使う道具だけを入れればよい）

## 0.0.1

### Patch Changes

- 4ef576c: アプリ向けの lint の共有設定を公開する。stylelint の規則 `kumiko/no-primitive-var` が、CSS の宣言の値と `@apply` などの引数に書いた primitive の CSS 変数（`--ds-color-blue-600` など）を検出する。`extends: ['@kumiko-ds/lint-config/stylelint']` で使う。`@kumiko-ds/tokens`（0.0.8 以上）と `stylelint`（16〜18）は peer の依存
