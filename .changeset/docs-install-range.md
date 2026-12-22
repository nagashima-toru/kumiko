---
'@kumiko-ds/docs': patch
---

README の入れ方を直す。`npm install -D "@kumiko-ds/docs@~0.0.1"` では `^0.0.1` で保存され、ガイドの更新が届かないため、`--save-prefix='~'` を付ける。すでに入れたアプリは、`package.json` の版を `~` に書き換える
