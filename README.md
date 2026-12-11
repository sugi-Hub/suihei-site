# S-labo 水平思考クイズ（フォルダなし版）

すべてのファイルをリポジトリの一番上に置くだけで動く構成です。
AI判定は `_worker.js`（Cloudflare Pages の advanced mode）が担当します。

## Cloudflare Pages の設定
- フレームワーク プリセット：なし（None）
- ビルド コマンド：`exit 0`
- ビルド出力ディレクトリ：空欄（受け付けない場合は `/`）
- 変数とシークレット：`OPENAI_API_KEY`（シークレット）

## 問題を直すとき
`puzzles.js`（画面用）と `_worker.js` の中の `PUZZLES`（AI判定用）の両方を同じように直してください。
