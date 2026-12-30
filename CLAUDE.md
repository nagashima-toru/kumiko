# kumiko（デザインシステム）の規約

複数の Web アプリで共通に使うデザインシステム。公開リポジトリで、npm の公開パッケージとして配る。各アプリは依存として取り込み、コピーしない。
文書・コメント・コミットメッセージ・PR は日本語で書く。

## 構成

- pnpm workspaces のモノレポ（Node は LTS）
- `@kumiko-ds/tokens`（`packages/tokens`）: デザイントークン。依存なし
- `@kumiko-ds/react`（`packages/react`）: React の部品。tokens・react・react-dom を peer に持つ（アプリが版を固定できるようにするため。開発用には devDependencies にも置く）。部品の一覧 `dist/components.json`（名前・説明・props）を、build が src の型と JSDoc から作って配る。手で書き足さず、props の説明は JSDoc に書く。画面のテンプレートは `packages/react/templates/` に置き、build が先頭に版を付けて `dist/templates` に写す。エージェントは例をそのまままねるので、`docs/layout.md` の型と部品だけで組み、生の値・自作の部品・要らない `div` を入れない。テンプレートを直すときは Storybook の「テンプレート」で、幅 375px と 1280px、light と dark を確かめる。npm に公開済み
- `@kumiko-ds/lint-config`（`packages/lint-config`）: アプリ向けの lint の共有設定。stylelint の規則 `kumiko/no-primitive-var`（CSS の primitive の CSS 変数の直接参照を検出）と、ESLint の規則 `kumiko/no-raw-color-class`（JSX のクラス名の Tailwind の既定の色・任意値の色・任意値の primitive を検出。Tailwind の色の名前を禁止の一覧にし、semantic とアプリの色は自然に通す）。tokens を peer に、eslint と stylelint を任意の peer に持つ。primitive の名前の一覧は tokens の配布物（`primitiveNames`）から読む。ソースは JS（JSDoc で型を書き、tsc で `dist` に出す）。npm に公開済み
- `@kumiko-ds/docs`（`packages/docs`）: デザインガイドを使う側のリポジトリから読めるように配る。正本は `docs/` の Markdown で、build で `dist` に写す（`packages/docs` に本文を書かない）。`docs/` の直下の `.md` はすべて配られる。`docs/agents.md` はエージェントが最初に読む 1 ページで、要点とリンクだけを書く（詳しい決まりはほかのガイドが正本）。部品を足したら「部品の使い分け」にも足す（漏れはテストで検出）。配るガイドの先頭には、build がガイドと前提の版を入れる。ガイドの外を指す相対リンクは build が GitHub の URL に替え、リンク切れ（ファイル・見出し）と、扱えない書き方（相対パスの画像・参照形式のリンク・HTML のリンクと画像）は build とテストで止まる。npm に公開済み。`docs/` か `packages/docs/README.md` を変える PR には `@kumiko-ds/docs` の changeset を足す（`docs/` はパッケージの外にあり、changesets は変更に気づかない。忘れると PR の `docs-changeset` の検査が落ちる。`pnpm check` には含まない。npm に出さなくてよい誤字の直しなどは、PR にラベル `no-docs-release` を付けて通す。空の changeset は使わない。main に空のものだけが残ると、`release.yml` が公開を飛ばすため）。Storybook のサイト（`apps/storybook`）にも、ページ（「ガイド」）と Markdown（`/guides/*.md`）で載せる。ガイドを足したら `apps/storybook/public/llms.txt` とガイドのページにも足す（漏れはテストで検出）
- スコープ `@kumiko-ds` で npm に公開済み（`@kumiko-ds/tokens`）。スコープはこれで確定（変えるとアプリの依存と import の書き換えが要るため、変えない）。名前は文書やコードに散らさない

## 守ること

- **個人名を入れない**: プロダクトの名前（リポジトリ名・パッケージ名・npm のスコープ）や文書の署名に個人名を入れない。GitHub のアカウント名が入る URL は対象外
- **main に直接 push しない**: 必ずブランチを切って PR にする。マージはレビューのあとにオーナーが行う（オーナーが自分の Claude Code セッションから行ってよい。PR を作ったセッションは自分でマージしない）
- **色や余白の生の値を部品に書かない**: `#2563eb` や `16px` を部品のコードに直接書かず、トークンを使う
- **部品の CSS の決まり**: 部品ごとの CSS を `packages/react/src/` に置き、build で `dist/styles.css` の 1 つにまとめる。中身はすべて `@layer components` に入れる（アプリの Tailwind のクラスが勝つ）。クラス名は `ds-` で始める。値は semantic の CSS 変数だけを使う。`body` の直下に出す部品には、種類によらず `z-index-overlay` を付ける（種類で段階を分けない。開いたときに `body` の最後へ足せば、あとから開いたものが手前に出る）
- **アプリが参照してよいのは semantic だけ**: primitive はアプリ・部品から参照禁止
- **特定のアプリに寄せない**: kumiko は汎用。トークンの説明に、特定のアプリでの使用回数・「アプリの〜に対応」・変更の経緯を書かない（テストで検出）。Tailwind の色との対応は `docs/adopting.md` の移行表に書く。1 つのアプリにしかない意味の色（区分・等級など）は kumiko に入れず、アプリが `--color-app-*` で定義する（kumiko は `app-` で始まる名前を使わない）
- **生成の失敗は、原因を分けてから直す**: `docs/checking.md` の「うまくいかなかったとき」の表で、例の誤り・部品の不具合・部品不足・指針不足・生成結果の問題のどれかに決める。文を足す前に、例を直せないか、lint で検出できないかを先に考える
- **kumiko に入れるかは「どのアプリでも必要になるか」で決める**: Issue や改善の候補を受けたら、`docs/adopting.md` の「kumiko で対応するか、アプリで対応するか」の基準で見る。kumiko で対応するのは (a) kumiko の誤り・不具合と (b) アプリに依らず要る汎用のものだけ。迷うものはオーナーが決める

## アクセシビリティ

目標の水準は「WCAG 2.2 の AA をすべて＋選んだ AAA の項目」。トークンで決められるものは値とテストで守る。

- 文字: 本文（`text-primary`・`text-secondary`・`text-strong`）は 7:1 以上（1.4.6）、それ以外の文字は 4.5:1 以上（1.4.3）。`text-disabled` は無効の部品と飾り専用で対象外
- 意味を伝えるアイコン・線・部品の境界・フォーカスの輪は 3:1 以上（1.4.11）。本文の行間は 1.5 倍以上（1.4.8）
- フォーカスの枠は 2px 以上（2.4.13）。押せる部品は 44px（2.5.5）、密な操作でも 24px 以上（2.5.8）
- 動きの時間は `prefers-reduced-motion: reduce` でほぼ 0（`0.01ms`。0ms だと `transitionend` が発火しない）にする（2.3.3）。注意と警告など、色だけで区別しない（1.4.1）
- **トークンを足す・値を変えるときは、コントラストのテスト（`packages/tokens/test/contrast.test.ts`）を通す**。文字の色や線の色のトークンには、想定する背景を `$extensions.kumiko.on` に書き（本文は `minContrast: 7`、非文字は `3`）、説明にも使いどころを書く。説明に書く比は基準の値（7:1・4.5:1・3:1）だけにし、実測の比や変更前の色の比は書かない（色を変えると古くなる。実測は Storybook が計算して表示し、テストで確かめる）。テストは sRGB に丸めた hex に加え、広い色域の画面（Display P3）と oklch のままの値でも基準を割らないことを確かめる
- 基準の一覧は Storybook の「アクセシビリティの基準」のページ

## トークン

3 層。値の定義は `packages/tokens/src/` の JSON（DTCG 形式）。

| 層        | 置き場所        | 役割                                                         |
| --------- | --------------- | ------------------------------------------------------------ |
| primitive | `src/primitive` | 生の値（`color-blue-600`）。アプリから参照禁止               |
| semantic  | `src/semantic`  | 用途の意味（`color-action-primary-hover`）。アプリが参照する |
| component | `src/component` | 部品固有。必要なときだけ                                     |

- 参照の向き: component → semantic → primitive。逆向き・飛ばしの参照はしない
- 命名は `{カテゴリ}-{対象}-{状態}`（例 `color-action-primary-hover`）。小文字の kebab-case
- 既定値のトークンには状態名 `default` を付ける（JSON で 1 つのノードが値と子を両方持てないため）
- CSS 変数は `--ds-` を頭に付ける（`--ds-color-action-primary-hover`）
- テーマは light が既定。dark は `src/themes/dark.json` で semantic を上書きし、`[data-theme="dark"]` に出力する。semantic の色はすべて dark の値を持つ（覆いの `overlay-scrim` を除く。テストで検出）。色を足すときは dark の値も決め、コントラストと色覚のテストは light と dark の両方で回る。切り替えはアプリが `html` の `data-theme` で行い、kumiko は `prefers-color-scheme` を見ない
- 出力は `packages/tokens/dist/`（git 管理外）: `tokens.css`（CSS 変数。色は Tailwind v4 と同じ oklch）・`base.css`（要素の既定: 境界線の色・文字色・背景・ring-offset の色・`color-scheme`。`@layer base`）・`theme.css`（Tailwind CSS v4 の `@theme`。semantic のみ登録。動きの時間は `duration-fast` などで使える。長さを指定しない `transition` の既定（`--default-transition-duration`）は fast（reduce で 0.01ms）。開閉など大きな動きには `duration-normal` などを付ける。画面幅は登録しない）・`theme-strict.css`（theme.css と同じ登録＋Tailwind 標準の色を消す）・`tokens.ts`（JS 用の定数と型。色は hex に丸める。dark で変わる値の `darkTokens` とテーマを指定する `tokenValue`、アプリが足した色を確かめる `contrastRatio` も出す）
- Tailwind 標準の色を消す（`--color-*: initial`）のは `theme-strict.css` だけ（strict に替える前に、`kumiko/no-raw-color-class` で生の色を無くしてもらう）。`theme.css` は残す（アプリが置き換えの途中でも取り込めるように。置き換えが済んだら strict に替える）。どちらも余白は `p-4` などの基準を残し、`--spacing` を変えない
- 数字の余白の段階（`space-4` など）は Tailwind を使わない CSS 向け。`theme.css` には登録しない
- `tokens.css` には primitive の CSS 変数も出る（semantic が `var()` で参照するため）が、アプリからの参照は禁止。stylelint の規則 `kumiko/no-primitive-var` が検出する（宣言の値と `@apply` などの引数）。アプリには `@kumiko-ds/lint-config` で配り、名前の一覧は tokens の `primitiveNames`（build で primitive の JSON から作る。色相を列挙しないので、`alpha`・`black`・`white` なども漏れない）。このリポジトリの `stylelint.config.js` は同じ規則を使い、build を待たずに lint できるよう一覧を src の JSON から作る（配る一覧と同じことをテストで確かめる）
- Tailwind v3 のプリセット（`tailwind-preset.js`）は作らない

## 開発

```sh
pnpm install
pnpm check      # lint → typecheck → test → build（CI と同じ）
pnpm lint       # eslint と prettier --check
pnpm format     # prettier --write
```

- バージョンは Changesets（semver、0.x から）。変更を入れる PR には `pnpm changeset` で変更メモを足す
  - 1.0.0 までは、機能追加も修正も patch にする（0.0.x のまま上げる）。互換を壊す変更（トークンの削除・改名、値の意味の変更）だけ minor にし、changeset に壊れる点と移り方を書く
  - 1.0.0 を出した後は Semantic Versioning に従う（互換を壊す変更は major、機能追加は minor、修正は patch）。1.0.0 を出す時期はオーナーが決める
- 依存の更新は Dependabot の PR（`.github/dependabot.yml`）で受ける。Dependabot の PR には changeset が付かない。開発用の依存（devDependencies）だけの更新なら changeset は要らない。それ以外の更新（パッケージの dependencies・peer の範囲を変えるとき）は、マージ直前の最後の手順として Dependabot のブランチへ `pnpm changeset` を足す（Dependabot が rebase・recreate するとブランチが作り直され、足した changeset が消えるので、その後は足し直す）。major の更新はグループに入れず 1 件ずつの PR で受け、変更点（入力名など）を確かめてからマージする。アクションは SHA で固定し、行末に版のコメントを付ける
- 依存を足す・上げるときは、公開から数日（目安は 3 日）たった版を選ぶ（公開日は `npm view <名前> time` で見る）。乗っ取られた版を避けるためと、公開直後の版が入っていると、Dependabot の npm の更新がすべて止まるため。急ぐ理由があって新しい版を入れるときは、PR に公開日と理由を書く
- `@kumiko-ds/react` の Radix（dialog・dropdown-menu・popover）は、範囲でなく 1 つの版に固定し、いつも一緒に上げる。中で使う `@radix-ui/react-dismissable-layer` が 2 つの版に分かれると、`Dialog` の中のメニューで Esc を押したときに両方閉じる。上げたら、`pnpm-lock.yaml` でこれが 1 つの版だけかを見る（テストでも確かめる）
- 各パッケージの `package.json` の `files` は `dist` のみ（tokens は中間ファイルの `dist/tokens.ts` を除く）
- `typecheck` は先に tokens と react を build する（react と Storybook が `dist` の型を参照しても、clone 直後に落ちないため）
- 公開は GitHub Actions の `release.yml` から。main への push で changeset があれば「バージョン更新 PR」を作り、それをマージすると `@kumiko-ds/tokens`・`@kumiko-ds/react`・`@kumiko-ds/lint-config`・`@kumiko-ds/docs` のうち、版が上がったものを公開する（版はパッケージごとに独立）
- 公開の認証は npm の Trusted Publishing（OIDC）。トークンは使わない（`NPM_TOKEN` は置かない）。npm の各パッケージ（`@kumiko-ds/tokens`・`@kumiko-ds/react`・`@kumiko-ds/lint-config`・`@kumiko-ds/docs`）の設定に、このリポジトリと `release.yml` を Trusted Publisher として登録してある。パッケージを新しく公開するときは、npm に一度手元から公開してパッケージを作り（Trusted Publisher はパッケージが無いと登録できない。手元では provenance を作れないので、`publishConfig.provenance` を一時的に外す）、Trusted Publisher を登録してから `release.yml` で公開する。ワークフローのファイル名を変えると公開できなくなるので、変えるときは npm の登録も直す。npm CLI 11.5.1 以上が要る（release.yml が確かめる）。provenance は常に付ける
- `release.yml` が作るバージョン更新 PR は `GITHUB_TOKEN` 由来のため CI が走らない。main のブランチ保護で `ci` を必須にするときは GitHub App のトークンに切り替える。また「Actions による PR 作成を許可」の設定がリポジトリに要る

## Storybook の skills

Storybook の公式の skills（`.claude/skills/`・`.agents/skills/`）を使う（#99 で、部品 3 件に使った結果を見て決めた）。使うのは、部品と story を変えるとき。トークンや文書だけの変更では使わなくてよい。

1. `/component-docs`: ほかの部品を中で使うときだけ、ファイルを直す前に、その部品の props・使い方を引く（部品そのものを直すときは、ソースを読む）
2. `/write-stories`: 作った部品・変えた部品の story を書く
3. 見た目が変わったら、`/ui-review` で変えた部品を Storybook で見られることを報告に書く

- skills の中のコマンド（`npx storybook …`）は `apps/storybook` で実行する
- `/component-docs` の前と、部品を変えたあと（`/ui-review` の前）に `pnpm --filter @kumiko-ds/tokens --filter @kumiko-ds/react build` を実行する。Storybook は部品を `packages/react/dist` から読むので、build していないとエラーも出ずに props が抜け、変えたあとは古い props と見た目が出る
- `/ui-review` で部品から story を探すときは、`packages/react/dist/` の `.js` のパスを渡す（`src` のパスでは story が見つからない）
- skills の手順がこの文書とぶつかるときは、この文書を優先する。story の説明とコメントは日本語で書き、色や余白の生の値を書かずにトークンを使い、「アクセシビリティ」の基準を守る
- story の形は、skills の決まりでなく kumiko の今の story に合わせる。`title` は「部品/〇〇」と書き、状態は 1 つのページに並べる。操作のあとの状態は、`play` のある story を別に足す
- 見本は、触ったときにアプリと同じように動く形にする。エラーの見本は `error` を固定で渡さず、正しく入れたら消え、消したらまた出るようにする（固定だと、触った人には部品の不具合に見える）。作ったら、ブラウザで実際に操作して確かめる
- `/test-stories` と `/storybook-setup` は使わない（どちらも story のテストに Vitest の addon が要るが、入れていない）
- `play` のある story を足すときと、その部品を変えるときは、Storybook で開いて `play` が成功することを確かめる（`pnpm check` と CI は `play` を実行しない）
- skills の手順書と `skills-lock.json` は生成物。手で直さない（Prettier の対象からも外している）
- skills を入れ直すときと Storybook を更新するときは、`AGENTS.md` に公式の英語の節が足されていないかを差分で見て、足されていたら消す（`AGENTS.md` はこの文書への案内だけにする）
