// 問題データの点検（GitHub Actions から実行）
// 1) 各問題の確定事項を、そのまま質問としてAIに送り、確定事項どおりに答えるかを見る
// 2) AIに「状況・真相・要点・確定事項」の食い違いや、真相を当てられない不備がないかを見てもらう
import fs from "node:fs";
const src = fs.readFileSync(new URL("../worker.js", import.meta.url), "utf8");
fs.writeFileSync(new URL("./_worker_test.mjs", import.meta.url), src.replace(/from "\.\/(puzzles|qcheck|posts|pages)\.js"/g, 'from "../$1.js"') + "\nexport { prompts, SYSTEM };\n");
const { prompts, SYSTEM } = await import("./_worker_test.mjs");
const { PUZZLES } = await import("../puzzles.js");
const KEY = process.env.OPENAI_API_KEY, MODEL = process.env.MODEL || "gpt-5.4-mini";
const ONLY = (process.env.IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
const targets = ONLY.length ? PUZZLES.filter((p) => ONLY.includes(p.id)) : PUZZLES;

async function chat(system, user) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST",
      headers: { authorization: "Bearer " + KEY, "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, messages: [{ role: "system", content: system }, { role: "user", content: user }],
        max_completion_tokens: 3000, reasoning_effort: "low", response_format: { type: "json_object" } }) });
    if (r.status === 429 || r.status >= 500) { await new Promise((s) => setTimeout(s, 2000 * (i + 1))); continue; }
    const j = await r.json(); if (!r.ok) return { err: JSON.stringify(j).slice(0, 200) };
    try { return JSON.parse((j.choices[0].message.content || "").match(/\{[\s\S]*\}/)[0]); } catch { return { err: "parse" }; }
  }
  return { err: "retry" };
}
const jobs = [];
for (const p of targets) for (const f of p.facts) {
  const m = f.match(/^(.*?)\s*→\s*(はい|いいえ|関係ない)/); if (!m) continue;
  const exp = { "はい": "yes", "いいえ": "no", "関係ない": "irrelevant" }[m[2]];
  jobs.push({ type: "fact", p, q: m[1].replace(/[。．]$/, "") + "？", exp, fact: f });
}
for (const p of targets) jobs.push({ type: "review", p });
const out = []; let idx = 0;
const REVIEW_SYS = "あなたは水平思考クイズ（ウミガメのスープ）の編集者です。日本語で、JSONだけを出力します。";
async function worker() {
  while (idx < jobs.length) {
    const j = jobs[idx++];
    if (j.type === "fact") {
      const r = await chat(SYSTEM, prompts.ask(j.p, { q: j.q, log: [] }));
      const got = String(r.a || r.err || "").toLowerCase();
      out.push({ ...j, p: j.p.id, got, ok: got === j.exp || (j.exp === "irrelevant" && got === "no") || (j.exp === "no" && got === "irrelevant" && false) });
    } else {
      const p = j.p;
      const r = await chat(REVIEW_SYS, `次の問題を点検してください。
【状況】${p.story}
【真相】${p.truth}
【正解に必要な要点】${p.key.join(" / ")}
【確定事項】
${p.facts.join("\n")}
【ヒント】${p.hints.join(" / ")}

確認すること：
1. 状況と真相に矛盾はないか
2. 確定事項が真相と食い違っていないか、答えが逆になっていないか
3. 状況の情報と「はい・いいえ」の質問だけで、真相にたどり着けるか（必要な手がかりが欠けていないか）
4. 真相とは別の答えでも筋が通ってしまわないか（別解）
5. ヒントが真相を言いすぎていないか
重大な問題だけを挙げ、細かい好みは書かないこと。問題がなければ issues を空にする。
出力：{"ok":true|false,"issues":["...","..."]}`);
      out.push({ type: "review", p: p.id, ok: r.ok !== false && !(r.issues || []).length, issues: r.issues || [r.err] });
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
const facts = out.filter((o) => o.type === "fact"), bad = facts.filter((o) => !o.ok);
const lines = [`# 問題データの点検（${MODEL}）`, "", `対象 ${targets.length}問／確定事項 ${facts.length}件中、確定事項どおり ${facts.length - bad.length}件（${(100 * (facts.length - bad.length) / facts.length).toFixed(1)}%）`, "", "## 確定事項と違う答えになったもの", ""];
for (const b of bad) lines.push(`- [${b.p}] ${b.fact} ／ AIの答え: ${b.got}`);
lines.push("", "## 編集者AIの指摘", "");
for (const r of out.filter((o) => o.type === "review" && !o.ok)) lines.push(`- [${r.p}] ` + r.issues.join(" ／ "));
const txt = lines.join("\n");
console.log(txt);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, txt);
