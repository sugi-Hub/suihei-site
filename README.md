# S-labo 水平思考クイズ

公開URL：https://slabo-bunko.com

すべてのファイルをリポジトリの一番上に置くだけで動く構成です（Cloudflare Workers）。
GitHub に保存（Commit）すると、Cloudflare が自動でビルドして公開します。

## 仕組み
- `worker.js`：AI判定（`/api/ai`）を担当。それ以外のファイルはそのまま配信
- `wrangler.jsonc`：Worker の設定
- `puzzles.js`：問題データ。**画面とAI判定の両方がここを読む**（直すのはここだけでOK）
- `config.js`：広告・投げ銭・運営者名・お問い合わせ先の設定
- `howto.html` / `about.html` / `privacy.html`：遊び方・このサイトについて・プライバシーポリシー（共通の見た目は `page.css` / `page.js`）
- `sw.js`：オフライン対応。ファイルを更新したら `VERSION` の数字を上げる
- `.assetsignore`：公開サイトで配信しないファイルの一覧（`worker.js`・`README.md` など）。サーバー用のファイルを増やしたらここにも書く
- `.gitignore`：GitHubに上げないファイルの一覧（APIキーを書く `.dev.vars` など）

## Cloudflare の設定
- Worker 名：suihei-site
- 設定 → ランタイム変数とシークレット：`OPENAI_API_KEY`（シークレット）
  - ※「ビルド」側の変数ではなく、ランタイム側に登録する

## 問題を追加するとき
`puzzles.js` に1件追加するだけ。`lv`（難易度 1〜5。★の数で、5がいちばん難しい）に合わせて、本棚の棚に自動で並びます。

## みんなの投稿（2026-12-14 追加）
- 投稿ページ `/post`（サブスク会員のみ）、管理画面 `/admin`、共有ページ `/q/問題ID`
- サーバー処理は `posts.js`（Durable Object `Posts`・SQLite）。流れ：投稿 → AIの事前チェック → 管理画面で承認 → 本棚の「みんなの投稿」に公開
- 通報が3件（REPORT_HIDE）たまると自動で非公開 → 管理画面で確認
- 管理画面を使うには、Cloudflare の Worker の「変数とシークレット」に **ADMIN_TOKEN**（16文字以上の合言葉、シークレット）を登録する
- サブスクの決済ができるまでは、管理画面で会員（投稿者番号）を手動で登録する
- テスト：`node tests/posts.test.mjs`
