# @kumiko-ds/docs

## 0.0.5

### Patch Changes

- 9367aca: エージェントが最初に読む要点 `agents.md`（部品の使い分け・禁止事項・配置の要点・調べる場所）を足しました。各ガイドの先頭に、ガイドの版と、前提にしたトークンと部品の版を書くようにしました。アプリの `CLAUDE.md` に書く行を、`agents.md` と部品の README を指す形に変えました。README を見て差し替えてください。
- 3af1e67: 画面の確かめ方 `checking.md`（スクリーンショット・axe・主要な操作の確認と、うまくいかなかったときの原因の分け方）を足しました。`agents.md` からも案内しています。
- 1ae546d: `agents.md` と、アプリの `CLAUDE.md` に書く行に、部品の一覧 `components.json` の引き方を足しました。
- 0a6119d: `agents.md` の部品の使い分けと `layout.md` の「その他」のメニューに、`Menu` を足しました。
- 91a86de: `agents.md` の部品の使い分けに `Table` を足しました。
- 96b5c26: `agents.md` に、画面のテンプレートの使い方を足しました。

## 0.0.4

### Patch Changes

- d059ee0: 取り込み方のガイドに、React の部品（`@kumiko-ds/react`）の入れ方と `styles.css` を読み込む位置を足しました。

## 0.0.3

### Patch Changes

- c827169: 重なりの順のトークン `z-index-sticky`（画面の中で貼り付ける要素）と `z-index-overlay`（ダイアログなど `body` の直下に出す手前の面）を足す。Tailwind では `z-sticky`・`z-overlay` で使える。使い分けは「アプリへの取り込み方」の「重なりの順（z-index）」に書いた

## 0.0.2

### Patch Changes

- 35f228b: README の入れ方を直す。`npm install -D "@kumiko-ds/docs@~0.0.1"` では `^0.0.1` で保存され、ガイドの更新が届かないため、`--save-prefix='~'` を付ける。すでに入れたアプリは、`package.json` の版を `~` に書き換える

## 0.0.1

### Patch Changes

- d97f5a1: デザインガイドを配るパッケージを公開する。取り込み方（`dist/adopting.md`）と画面の配置の型（`dist/layout.md`）を、kumiko を使うアプリのリポジトリから人もエージェントも読める。README に、アプリの `CLAUDE.md` に足す 1 行を載せた
