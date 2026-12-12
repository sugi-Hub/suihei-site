/* ==========================================================
 *  S-labo 水平思考クイズ  サイトの設定
 *  ここの " " の中を書き換えて保存（GitHubなら鉛筆マーク→Commit）するだけで反映されます。
 *  空 "" のままなら、その機能は表示されません（今の見た目のまま）。
 * ========================================================== */
export const SITE = {
  // 応援（投げ銭）ページのURL。https:// から始まるもの
  //   例: "https://buymeacoffee.com/あなたのID" / "https://ko-fi.com/あなたのID" / OFUSE のページURL
  tipUrl: "https://ofuse.me/cffd90db",

  // 応援ボタンに表示する文字
  tipLabel: "☕ 作者を応援する",

  // Google AdSense のサイト運営者ID
  //   例: "ca-pub-1234567890123456"
  //   入れると、全ページで確認用タグと広告スクリプトが自動で読み込まれます（審査の申請時にも使えます）
  adsenseClient: "",

  // AdSense で作った「広告ユニット」の番号（data-ad-slot の数字）
  adSlotShelf: "",   // 本棚の下に出す広告
  adSlotResult: "",  // 正解した後の画面に出す広告

  // ページ下などに表示する運営者名（任意）
  operator: "S-labo",

  // お問い合わせ先（任意）。メールアドレス、または https:// から始まるフォームのURL
  //   「このサイトについて」「プライバシーポリシー」に表示されます
  contact: "sugilabo.games@gmail.com"
};
