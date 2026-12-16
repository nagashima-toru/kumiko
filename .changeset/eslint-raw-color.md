---
'@kumiko-ds/lint-config': patch
---

ESLint の規則 `kumiko/no-raw-color-class` と共有設定 `@kumiko-ds/lint-config/eslint` を足す。JSX のクラス名（`className`・`class` と `clsx`・`cn` などの引数）に書いた Tailwind の既定の色（`bg-gray-500`・`text-white` など）・任意値の色（`bg-[#2563eb]`・`bg-[red]`）・任意値の Tailwind の色の CSS 変数（`bg-[var(--color-gray-500)]`）・任意値の primitive の CSS 変数（`bg-[var(--ds-color-blue-600)]`）を検出する。`eslint`（9〜10）と `stylelint` は任意の peer の依存にした（使う道具だけを入れればよい）
