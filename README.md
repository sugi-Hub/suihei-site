# S-labo 水平思考クイズ（Webサイト版・PWA対応）

本棚から一冊を選んで真相を推理する水平思考クイズです。
Cloudflare Pages に置くと、**ゲーム本体（Webページ）**と **AI判定用の小さなサーバー**が一緒に公開されます。
スマホでは「ホーム画面に追加」でアプリのように遊べ、オフラインでも本棚・演出・効果音・用意したヒントが使えます（AIへの質問だけはネット接続が必要です）。

---

## フォルダ構成

```
suihei-site/
├─ public/                 … 公開されるファイル
│  ├─ index.html           … ゲーム本体（本棚・3D演出・効果音・画面）
│  ├─ puzzles.js           … 問題データ（10問：状況・真相・確定事項・ヒント）
│  ├─ privacy.html         … プライバシーポリシー（【】内を書き換えてください）
│  ├─ manifest.webmanifest … ホーム画面に追加するための設定
│  ├─ sw.js                … オフライン対応（Service Worker）
│  └─ icons/               … アプリアイコン
├─ functions/api/ai.js     … AI判定サーバー（/api/ai）。APIキーはここでだけ使う
├─ .dev.vars.example       … 手元で試すとき用のAPIキー設定の見本
└─ .gitignore
```

---

## 公開手順（コマンド操作なし・ブラウザだけで完了）

### 1. AI の APIキーを用意する（OpenAI か Claude のどちらか一方）
**OpenAI を使う場合（既定）**
1. https://platform.openai.com にログインし、残高（クレジット）があることを確認します。
2. **API keys** で新しいキー（`sk-` で始まる）を作成し、控えておきます（他人に見せない・GitHubに上げない）。
3. **Limits（利用上限・予算）を設定**しておくと、想定外にアクセスが増えても安心です。前払いのクレジットだけで使っている場合は、残高を使い切った時点でAIが止まり、それ以上は請求されません。

**Claude（Anthropic）を使う場合**
1. https://console.anthropic.com で **API Keys** からキーを作成し、**利用上限（Spend limit）**を設定します。

### 2. GitHub にファイルを置く
1. https://github.com で **New repository** → 名前（例：`suihei-quiz`）を付けて作成（Private でも可）。
2. 作成したリポジトリで **Add file → Upload files** を選び、この zip を展開した **`suihei-site` フォルダの中身**（`public` と `functions` フォルダ、`README.md` など）をドラッグ＆ドロップ → **Commit changes**。
   - `public/index.html` と `functions/api/ai.js` が、リポジトリの直下からこの位置にあることを確認してください。

### 3. Cloudflare Pages で公開する
1. https://dash.cloudflare.com に登録・ログイン。
2. **Workers & Pages** → **Create application** → **Pages** → **Connect to Git** → GitHub を連携し、手順2のリポジトリを選択。
3. ビルド設定を次のとおりにして **Save and Deploy**：

   | 項目 | 設定値 |
   |---|---|
   | Framework preset | None |
   | Build command | `exit 0` |
   | Build output directory | `public` |
   | Root directory | （空欄のまま） |

4. 公開が終わったら、プロジェクトの **Settings → Variables and Secrets**（環境変数）で次を追加します：

   | 名前 | 値 | 種類 |
   |---|---|---|
   | `OPENAI_API_KEY` | 手順1のOpenAIのAPIキー | **Secret（暗号化）** |

   （Claudeを使う場合は、代わりに `ANTHROPIC_API_KEY` を登録します）

5. **Deployments** タブから最新のデプロイを **Retry deployment**（環境変数は再デプロイ後に反映されます）。
6. `https://（プロジェクト名）.pages.dev` を開き、本を選んで質問できれば完成です。

> APIキーを設定する前に開くと「AIの準備ができていません」と表示されます（本棚や演出は動きます）。

### 4. 公開前に書き換えるところ
- `public/privacy.html` の【制定日】【運営者名】【連絡先】
- 必要なら独自ドメイン：Cloudflare Pages の **Custom domains** から追加できます。

---

## 費用と安全のしくみ

- **APIキーはサーバー側だけ**で使い、ブラウザには一切出ません。
- AIへの指示文と問題の真相はサーバーで組み立てるので、`/api/ai` を「何でも聞けるAI」として悪用することはできません（決まった10問の判定以外には使えない形です）。
- 入力は質問120字・解答300字まで。同じ人（IP）から**1分あたり20回まで**（`PER_MINUTE_LIMIT` で変更可）。
- 他のサイトのページからの呼び出しは拒否します。
- モデルは OpenAI なら質問・ヒント・判定とも `gpt-5.4-mini`、Claude なら質問・ヒントに軽量モデル、判定に上位モデルを使います（下の環境変数で変更可）。
- **最も確実な費用対策は、手順1の API 提供元側の利用上限（またはクレジット残高）**です。独自ドメインを使う場合は、Cloudflare の **Security → WAF → Rate limiting rules** で `/api/ai` への回数制限を追加するとさらに安心です。

### 任意の環境変数
| 名前 | 内容 | 既定値 |
|---|---|---|
| `AI_PROVIDER` | `openai` または `anthropic`（両方のキーを登録したときに選ぶ） | `openai` |
| `MODEL_FAST` | 質問・ヒントに使うモデル（より安くするなら OpenAI は `gpt-5.4-nano`） | OpenAI: `gpt-5.4-mini` ／ Claude: `claude-haiku-5-5` |
| `MODEL_JUDGE` | 解答判定に使うモデル | OpenAI: `gpt-5.4-mini` ／ Claude: `claude-sonnet-5-5` |
| `PER_MINUTE_LIMIT` | 1分あたりの上限回数（1人あたり） | `20` |
| `ALLOWED_ORIGINS` | 独自ドメイン以外から呼ぶ場合に許可するオリジン（カンマ区切り） | なし |

---

## 更新のしかた
- GitHub 上のファイルを書き換えて Commit すると、Cloudflare が自動で再公開します。
- 問題の追加・修正は `public/puzzles.js` を編集します（ページとサーバーの両方がこのファイルを使います）。
- ホーム画面に追加した人へ確実に新しい版を届けたいときは、`public/sw.js` の `VERSION`（`suihei-v1`）の数字を上げてください。

## 手元で試す（任意・Node.js が必要）
```
cp .dev.vars.example .dev.vars   # 中にAPIキーを書く（GitHubには上げない）
npx wrangler pages dev public
```
→ http://localhost:8788 で確認できます。

## 内容についての注意
- 一部の物語は、死・事故・安楽死などを題材にしています（本棚の下に注意書きを表示しています）。
- AIの判定はまれに誤ることがあります。⚙の「降参して真相を見る」でいつでも真相を確認できます。
