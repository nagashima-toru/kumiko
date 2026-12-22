# @kumiko-ds/docs

kumiko デザインシステムのデザインガイドです。kumiko を使うアプリのリポジトリから、人もエージェントも読めるように Markdown のまま配ります。

| ファイル           | 内容                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------- |
| `dist/adopting.md` | 取り込みの手順、アプリ独自の色の決まり、Tailwind の色からの移行表、グラフの色          |
| `dist/layout.md`   | 画面の配置の型（見出しの操作・一覧のツールバー・一括操作・読み込み中・空・エラーなど） |

## 入れ方

```sh
npm install -D --save-prefix='~' @kumiko-ds/docs
```

`package.json` に `~0.0.1` の形（0.0.x の更新を受け取る）で入ったことを確かめてください。`--save-prefix` を付けないと `^0.0.1` になり、0.0.1 に固定されてガイドの更新が届きません（npm は `@~0.0.1` と指定しても `^` で保存します）。

`@kumiko-ds/tokens` の版を上げるときは、このパッケージも一緒に上げてください（ガイドは新しいトークンを前提に書き直すことがあります）。

## エージェントへの読ませ方

アプリの `CLAUDE.md`（または `AGENTS.md`）に、次の 1 行を足します。

```md
- 画面を作る・直すときは、先に `node_modules/@kumiko-ds/docs/dist/adopting.md`（トークンの使い方）と `node_modules/@kumiko-ds/docs/dist/layout.md`（画面の配置の型）を読み、それに従う
```

- 依存を入れた後に読めます。エージェントが動く環境で、先に `npm ci` などを済ませてください
- モノレポでは、このパッケージを入れたアプリの `node_modules` を指すように、パスを直してください
- スクリプトから場所を調べるときは `import.meta.resolve('@kumiko-ds/docs/layout.md')` を使えます

ガイドの正本は [kumiko のリポジトリの docs/](https://github.com/nagashima-toru/kumiko/tree/main/docs) です。誤りや改善の提案は [Issue](https://github.com/nagashima-toru/kumiko/issues) へお願いします。

ライセンスは MIT です。
