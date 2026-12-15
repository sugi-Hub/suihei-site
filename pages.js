/*
 * 検索エンジンや広告の審査でも読める、サーバーで組み立てるページ
 *   /puzzles        … 問題一覧（150問。難易度ごと。問題文つき）
 *   /puzzles/<id>   … 1問ずつの紹介ページ（問題文・難易度・分類。真相は載せない）
 *   /sitemap.xml    … サイトマップ
 * 見た目は page.css（遊び方・このサイトについて と同じ）
 */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const STARS = (n) => "★".repeat(n) + "☆".repeat(5 - n);
const LV_NAME = { 1: "やさしい", 2: "ふつうより少しやさしい", 3: "ふつう", 4: "むずかしい", 5: "とてもむずかしい" };
export const NAV = `<a href="/">本棚（遊ぶ）</a> ・ <a href="/puzzles">問題一覧</a> ・ <a href="/howto">遊び方</a> ・ <a href="/about">このサイトについて</a> ・ <a href="/news">更新情報</a> ・ <a href="/contact">お問い合わせ</a><br><a href="/privacy">プライバシーポリシー</a> ・ <a href="/terms">利用規約</a> ・ <a href="/tokushoho">特定商取引法に基づく表記</a><br>© S-labo`;

function layout({ title, desc, canonical, h1, sub, body, jsonld }) {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="https://slabo-bunko.com/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#140c06">
<link rel="icon" type="image/png" sizes="64x64" href="/favicon-64.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Yuji+Boku&display=swap">
<link rel="stylesheet" href="/page.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>` : ""}
</head>
<body>
<main class="pg">
<div class="top"><a href="/" aria-label="本棚に戻る">←</a><div><small>${esc(sub || "S-labo 水平思考文庫")}</small><h1>${esc(h1)}</h1></div></div>
${body}
<footer>${NAV}</footer>
</main>
<script type="module" src="/page.js"></script>
</body>
</html>`;
}

const html = (s) => new Response(s, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600" } });

export function puzzleList(PUZZLES, origin) {
  const groups = [1, 2, 3, 4, 5].map((lv) => ({ lv, ps: PUZZLES.filter((p) => p.lv === lv) }));
  const body = `<p class="lead">S-labo水平思考クイズに収録している全${PUZZLES.length}問の一覧です。どの問題も、AIに「はい・いいえ」で答えられる質問をして、物語の真相を推理します。題名を押すと問題の紹介ページ、「遊ぶ」を押すとすぐに遊べます。</p>
<p class="note">難易度は★1〜★5の5段階（★5がいちばん難しい）。真相はこのページには載せていません。</p>
<nav class="card" aria-label="難易度へ移動">${groups.map((g) => `<a href="#lv${g.lv}">${STARS(g.lv)}（${g.ps.length}問）</a>`).join("<br>")}</nav>
${groups.map((g) => `<h2 id="lv${g.lv}">難易度 ${STARS(g.lv)}　${LV_NAME[g.lv]}（${g.ps.length}問）</h2>
<ol class="plist">${g.ps.map((p) => `<li><a href="/puzzles/${p.id}"><b>${esc(p.title)}</b></a> <span class="note">${esc(p.cat)}</span><br><span class="note">${esc(p.story.length > 70 ? p.story.slice(0, 70) + "…" : p.story)}</span> <a href="/q/${p.id}">遊ぶ →</a></li>`).join("")}</ol>`).join("\n")}`;
  return html(layout({
    title: `問題一覧（全${PUZZLES.length}問）| S-labo水平思考クイズ`,
    desc: `AIと遊べる水平思考クイズ（ウミガメのスープ）全${PUZZLES.length}問の一覧。難易度★1〜★5の5段階で、定番の問題から実話や名作をもとにした問題まで収録しています。`,
    canonical: origin + "/puzzles", h1: `問題一覧（全${PUZZLES.length}問）`, body,
    jsonld: { "@context": "https://schema.org", "@type": "ItemList", name: "S-labo水平思考クイズ 問題一覧", numberOfItems: PUZZLES.length,
      itemListElement: PUZZLES.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: origin + "/puzzles/" + p.id, name: p.title })) },
  }));
}

export function puzzlePage(PUZZLES, id, origin) {
  const i = PUZZLES.findIndex((p) => p.id === id);
  if (i < 0) return null;
  const p = PUZZLES[i];
  const same = PUZZLES.filter((x) => x.lv === p.lv && x.id !== p.id);
  const k = same.findIndex((x) => x.id > p.id);
  const near = (k < 0 ? same.slice(0, 4) : same.slice(k, k + 4).concat(same.slice(0, Math.max(0, 4 - (same.length - k))))).slice(0, 4);
  const prev = PUZZLES[(i - 1 + PUZZLES.length) % PUZZLES.length], next = PUZZLES[(i + 1) % PUZZLES.length];
  const body = `<p class="note">${esc(p.cat)} ／ 難易度 ${STARS(p.lv)}（${LV_NAME[p.lv]}）</p>
<div class="card"><h2 style="margin-top:4px">問題</h2><p class="lead">${esc(p.story)}</p></div>
<p><a class="btn" href="/q/${p.id}">この問題で遊ぶ（AIに質問する）</a></p>
<h2>遊び方</h2>
<p>「はい」「いいえ」で答えられる質問をAIに送って、手がかりを集めます。たとえば「${esc(sampleQ(p))}」のように聞いてみましょう。答えは「はい」「いいえ」「関係ない」のどれかで返ってきます。</p>
<p>行きづまったら「ヒント」を使えます（全${p.hints.length + 2}段階）。真相がわかったと思ったら「解答」から自分の言葉で書いて送ると、AIが判定します。くわしくは<a href="/howto">遊び方</a>をご覧ください。</p>
<h2>同じ難易度の問題</h2>
<ul>${near.map((x) => `<li><a href="/puzzles/${x.id}">${esc(x.title)}</a> <span class="note">${esc(x.cat)}</span></li>`).join("")}</ul>
<p class="note"><a href="/puzzles/${prev.id}">← ${esc(prev.title)}</a> ／ <a href="/puzzles">問題一覧</a> ／ <a href="/puzzles/${next.id}">${esc(next.title)} →</a></p>`;
  return html(layout({
    title: `${p.title}（難易度★${p.lv}）| S-labo水平思考クイズ`,
    desc: p.story.slice(0, 110),
    canonical: origin + "/puzzles/" + p.id, h1: p.title, sub: `S-labo 水平思考文庫 ／ ${p.cat}`, body,
    jsonld: { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "本棚", item: origin + "/" },
      { "@type": "ListItem", position: 2, name: "問題一覧", item: origin + "/puzzles" },
      { "@type": "ListItem", position: 3, name: p.title, item: origin + "/puzzles/" + p.id }] },
  }));
}

// 質問の例（どの問題にも使える一般的なもの。答えの手がかりは出さない）
function sampleQ(p) {
  const Q = ["それは事故でしたか？", "登場人物は一人だけですか？", "お金が関係していますか？", "昔の話ですか？", "誰かがうそをついていますか？", "場所は家の中ですか？"];
  let h = 0; for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return Q[h % Q.length];
}

export function sitemap(PUZZLES, origin) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = ["/", "/puzzles", "/howto", "/about", "/news", "/contact", "/privacy", "/terms", "/tokushoho"].map((u) => [u, u === "/" || u === "/puzzles" ? "0.9" : "0.5"])
    .concat(PUZZLES.map((p) => ["/puzzles/" + p.id, "0.7"]));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, pr]) => `<url><loc>${origin}${u}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join("\n")}
</urlset>`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
