/* 遊び方・このサイトについて・プライバシーポリシー 共通
 * ・config.js の運営者名・連絡先を data-site="operator" などの場所に入れる
 * ・AdSense の番号があれば確認用タグと広告スクリプトを読み込む（同意メッセージの表示にも必要） */
let SITE = {};
try { SITE = (await import("./config.js")).SITE || {}; } catch (e) { SITE = {}; }

const okUrl = (u) => typeof u === "string" && /^https:\/\/[^\s"'<>]+$/.test(u);
const okMail = (u) => typeof u === "string" && /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(u);

document.querySelectorAll('[data-site="operator"]').forEach((el) => {
  if (SITE.operator) el.textContent = SITE.operator;
});
document.querySelectorAll('[data-site="contact"]').forEach((el) => {
  const c = SITE.contact;
  if (okUrl(c)) { const a = document.createElement("a"); a.href = c; a.target = "_blank"; a.rel = "noopener"; a.textContent = "お問い合わせフォーム"; el.replaceChildren(a); }
  else if (okMail(c)) { el.textContent = c; }
});
document.querySelectorAll('[data-site="tip"]').forEach((el) => {
  if (!okUrl(SITE.tipUrl)) el.hidden = true;
});

if (typeof SITE.adsenseClient === "string" && /^ca-pub-\d{10,20}$/.test(SITE.adsenseClient)) {
  const m = document.createElement("meta"); m.name = "google-adsense-account"; m.content = SITE.adsenseClient; document.head.append(m);
  const sc = document.createElement("script"); sc.async = true; sc.crossOrigin = "anonymous";
  sc.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(SITE.adsenseClient);
  document.head.append(sc);
}
