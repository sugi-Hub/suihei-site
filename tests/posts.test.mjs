// みんなの投稿のサーバー処理のテスト（node tests/posts.test.mjs）。AI・保存場所はまねたもので動かす
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import worker, { Posts } from "../worker.js";

function fakeState() {
  const db = new DatabaseSync(":memory:");
  return { storage: { sql: { exec(q, ...a) {
    const st = db.prepare(q); const rows = /^\s*(SELECT|PRAGMA)/i.test(q) ? st.all(...a) : (st.run(...a), []);
    return { toArray: () => rows.map((r) => ({ ...r })) };
  } } } };
}
function ns(Cls) { const objs = new Map(); return { idFromName: (n) => n, get: (id) => { if (!objs.has(id)) objs.set(id, new Cls(fakeState())); const o = objs.get(id); return { fetch: (u, init) => o.fetch(new Request(u, init)) }; } }; }
class FakeQuota { constructor() { this.v = { n: 0 }; } async fetch(r) { const { op, limit } = await r.json(); if (op === "take") { if (this.v.n >= limit) return Response.json({ ok: false, n: this.v.n }); this.v.n++; } return Response.json({ ok: true, n: this.v.n }); } }
let aiReply = { verdict: "ok", problems: [], suggest_lv: 2, summary: "問題なし" };
globalThis.fetch = async (u, init) => {
  const body = JSON.parse(init.body); const txt = body.messages[1].content;
  const out = txt.includes("審査担当") ? aiReply : { a: "yes", note: "" };
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(out) } }] }), { status: 200 });
};
const env = { OPENAI_API_KEY: "x", ADMIN_TOKEN: "0123456789abcdef-secret", POSTS: ns(Posts), QUOTA: ns(FakeQuota),
  ASSETS: { fetch: async () => new Response("<html><head><title>t</title></head></html>", { headers: { "content-type": "text/html" } }) } };
let ipn = 0;
const call = async (body, { cid = "author-cid-1", admin } = {}) => {
  const h = { "content-type": "application/json", "X-Client-Id": cid, "CF-Connecting-IP": "10.0.0." + (ipn++ % 250) };
  if (admin) h["X-Admin-Token"] = admin;
  const r = await worker.fetch(new Request("https://slabo-bunko.com/api/posts", { method: "POST", headers: h, body: JSON.stringify(body) }), env, {});
  return [r.status, await r.json()];
};
const post = {
  agree: true, title: "消えた傘", pen: "テスト", lv: 2, icon: "rain", color: 1,
  story: "雨の日、男は傘を持って家を出たのに、帰ってきたときにはびしょ濡れだった。なぜだろう？",
  truth: "男は駅で、傘を持っていないおばあさんに自分の傘を貸してあげたので、自分は濡れて帰ってきた。",
  key: ["傘を他の人に貸した"], accept: "", hints: ["傘はなくしたわけではない", "誰かの役に立った"],
  facts: ["男は傘を人に貸した → はい", "傘は盗まれた → いいえ", "男は駅に行った → はい", "傘は壊れた → いいえ", "天気予報 → 関係ない"],
};
const A = env.ADMIN_TOKEN;

// 会員でないと投稿できない
let [st, r] = await call({ op: "submit", post });
assert.equal(st, 403); assert.equal(r.error, "members_only");
// 管理者以外は会員を登録できない
[st] = await call({ op: "member_set", cid: "author-cid-1" }, { admin: "wrong-token-xxxxxxxx" }); assert.equal(st, 403);
[st, r] = await call({ op: "member_set", cid: "author-cid-1", note: "テスト" }, { admin: A }); assert.equal(r.ok, true);
// 入力チェック
[st, r] = await call({ op: "submit", post: { ...post, facts: ["だめな形"] } }); assert.equal(st, 400); assert.match(r.message, /確定事項/);
[st, r] = await call({ op: "submit", post: { ...post, story: post.story + " https://example.com" } }); assert.equal(st, 400); assert.match(r.message, /URL/);
[st, r] = await call({ op: "submit", post: { ...post, agree: false } }); assert.equal(st, 400);
// 投稿 → 審査待ち（本棚には出ない）
[st, r] = await call({ op: "submit", post }); assert.equal(st, 200); const id = r.id; assert.match(id, /^u_/);
[st, r] = await call({ op: "list" }); assert.equal(r.posts.length, 0);
[st, r] = await call({ op: "me" }); assert.equal(r.member, true); assert.equal(r.posts[0].status, "pending");
// 本人は審査中でも試し遊びできる・他人は見えない
[st, r] = await call({ op: "get", id }); assert.equal(st, 200); assert.equal(r.mine, true);
[st] = await call({ op: "get", id }, { cid: "other-cid-22" }); assert.equal(st, 404);
const ask = async (cid) => { const res = await worker.fetch(new Request("https://slabo-bunko.com/api/ai", { method: "POST", headers: { "content-type": "application/json", "X-Client-Id": cid, "CF-Connecting-IP": "10.1.0." + (ipn++ % 250) }, body: JSON.stringify({ kind: "ask", id, q: "男は傘を人に貸した？", log: [] }) }), env, {}); return [res.status, await res.json()]; };
[st, r] = await ask("author-cid-1"); assert.equal(st, 200); assert.equal(r.a, "yes");
[st] = await ask("other-cid-22"); assert.equal(st, 400);
// 管理画面：AIの確認結果が付いている → 承認（難易度も直せる）
[st, r] = await call({ op: "admin_list", status: "pending" }, { admin: A }); assert.equal(r.posts[0].ai.verdict, "ok"); assert.equal(r.posts[0].ai.suggest_lv, 2);
[st, r] = await call({ op: "admin_set", id, status: "approved", lv: 3 }, { admin: A }); assert.equal(r.ok, true);
[st, r] = await call({ op: "list" }); assert.equal(r.posts.length, 1); assert.equal(r.posts[0].lv, 3); assert.equal(r.posts[0].cat, "みんなの投稿");
assert.equal(JSON.stringify(r.posts[0]).includes("author-cid-1"), false, "投稿者IDを公開しない");
[st, r] = await ask("other-cid-22"); assert.equal(st, 200);
// 通報：本人は不可、同じ人は1回、3人で自動非公開
[st, r] = await call({ op: "report", id, kind: "broken" }); assert.equal(st, 400); assert.equal(r.error, "own_post");
for (const c of ["rep-aaaaaaaa", "rep-aaaaaaaa", "rep-bbbbbbbb"]) await call({ op: "report", id, kind: "inappropriate", text: "テスト" }, { cid: c });
[st, r] = await call({ op: "list" }); assert.equal(r.posts.length, 1, "2人ではまだ公開");
await call({ op: "report", id, kind: "copyright" }, { cid: "rep-cccccccc" });
[st, r] = await call({ op: "list" }); assert.equal(r.posts.length, 0, "3人で非公開");
[st, r] = await call({ op: "admin_list", status: "hidden" }, { admin: A }); assert.equal(r.posts[0].reportList.length, 3);
// 確認して問題なし → 再公開（通報は消える）
await call({ op: "admin_set", id, status: "approved" }, { admin: A });
[st, r] = await call({ op: "list" }); assert.equal(r.posts.length, 1);
// 1日の投稿数の上限（既定3）
await call({ op: "submit", post }); await call({ op: "submit", post });
[st, r] = await call({ op: "submit", post }); assert.equal(st, 403); assert.equal(r.error, "post_limit");
// 本人の削除・他人は削除できない
[st, r] = await call({ op: "delete", id }, { cid: "other-cid-22" }); assert.equal(st, 404); assert.equal(r.error, "not_found");
[st, r] = await call({ op: "delete", id }); assert.equal(r.ok, true);
[st, r] = await call({ op: "list" }); assert.equal(r.posts.length, 0);
// AIが失敗しても投稿は受け付ける（運営が直接確認）
await call({ op: "member_set", cid: "author-cid-9" }, { admin: A });
globalThis.fetch = async () => new Response("err", { status: 500 });
[st, r] = await call({ op: "submit", post }, { cid: "author-cid-9" }); assert.equal(st, 200);
[st, r] = await call({ op: "admin_list", status: "pending" }, { admin: A }); assert.ok(r.posts.some((p) => p.ai.verdict === "error"));
// 会員の期限切れ
await call({ op: "member_set", cid: "author-cid-9", until: "2020-01-01" }, { admin: A });
[st, r] = await call({ op: "me" }, { cid: "author-cid-9" }); assert.equal(r.member, false);
console.log("posts tests: all passed");

// ===== 正答率・いいね・お知らせ =====
{
  let [st, r] = await call({ op: "result", id: "umigame", ok: true }, { cid: "pl-aaaaaaaa" });
  assert.equal(r.ok, true);
  await call({ op: "result", id: "umigame", ok: false }, { cid: "pl-aaaaaaaa" }); // 2回目は数えない
  await call({ op: "result", id: "umigame", ok: false }, { cid: "pl-bbbbbbbb" });
  [st] = await call({ op: "result", id: "nonexistent", ok: true }, { cid: "pl-aaaaaaaa" }); assert.equal(st, 404);
  [st, r] = await call({ op: "like", id: "umigame", on: true }, { cid: "pl-aaaaaaaa" }); assert.equal(r.n, 1);
  await call({ op: "like", id: "umigame", on: true }, { cid: "pl-aaaaaaaa" });
  [st, r] = await call({ op: "like", id: "umigame", on: true }, { cid: "pl-bbbbbbbb" }); assert.equal(r.n, 2);
  [st, r] = await call({ op: "like", id: "umigame", on: false }, { cid: "pl-bbbbbbbb" }); assert.equal(r.n, 1);
  [st, r] = await call({ op: "stats" }); assert.deepEqual(r.stats.umigame, [1, 2, 1]);
  [st, r] = await call({ op: "mylikes" }, { cid: "pl-aaaaaaaa" }); assert.deepEqual(r.likes, ["umigame"]);
  [st] = await call({ op: "notice_add", title: "更新のお知らせ", body: "本文" }); assert.equal(st, 403);
  [st, r] = await call({ op: "notice_add", title: "更新のお知らせ", body: "50問追加しました", lang: "ja" }, { admin: A }); assert.equal(r.ok, true);
  [st, r] = await call({ op: "notices" }); assert.equal(r.notices[0].title, "更新のお知らせ");
  await call({ op: "notice_delete", id: r.notices[0].id }, { admin: A });
  console.log("stats/notice tests: all passed");
}

// ===== お問い合わせ =====
{
  let [st, r] = await call({ op: "contact", body: "短い" }); assert.equal(st, 400);
  [st, r] = await call({ op: "contact", body: "問題の答えが変だと思います。", email: "bad" }); assert.equal(st, 400);
  [st, r] = await call({ op: "contact", name: "太郎", email: "a@example.com", kind: "puzzle", body: "問題の答えが変だと思います。" }); assert.equal(r.ok, true);
  [st] = await call({ op: "contact_list" }); assert.equal(st, 403);
  [st, r] = await call({ op: "contact_list" }, { admin: A }); assert.equal(r.contacts[0].name, "太郎");
  for (let k = 0; k < 4; k++) await call({ op: "contact", body: "テストのお問い合わせです" });
  [st, r] = await call({ op: "contact", body: "テストのお問い合わせです" }); assert.equal(st, 429);
  await call({ op: "contact_delete", id: 1 }, { admin: A });
  console.log("contact tests: all passed");
}
