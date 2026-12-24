---
'@kumiko-ds/tokens': patch
'@kumiko-ds/docs': patch
---

重なりの順のトークン `z-index-sticky`（画面の中で貼り付ける要素）と `z-index-overlay`（ダイアログなど `body` の直下に出す手前の面）を足す。Tailwind では `z-sticky`・`z-overlay` で使える。使い分けは「アプリへの取り込み方」の「重なりの順（z-index）」に書いた
