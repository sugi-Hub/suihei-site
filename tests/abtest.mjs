// AI判定の比較テスト（mini と nano）。GitHub Actions から実行する。
// 本番の worker.js の問題文（プロンプト）とAPIの呼び方をそのまま使う。
import fs from "node:fs";
const src = fs.readFileSync(new URL("../worker.js", import.meta.url), "utf8");
fs.writeFileSync(new URL("./_worker_test.mjs", import.meta.url), src.replace(/from "\.\/(puzzles|qcheck)\.js"/g, 'from "../$1.js"') + "\nexport { prompts, SYSTEM };\n");
const { prompts, SYSTEM } = await import("./_worker_test.mjs");
const { PUZZLES } = await import("../puzzles.js");
const cases = JSON.parse(fs.readFileSync(new URL("./cases.json", import.meta.url), "utf8"));
const KEY = process.env.OPENAI_API_KEY;
const MODELS = (process.env.MODELS || "gpt-5.4-mini,gpt-5.4-nano").split(",");
const REPEAT = Number(process.env.REPEAT || 2);
const PRICE = { "gpt-5.4-mini": [0.75, 4.5], "gpt-5.4-nano": [0.2, 1.25] };

async function call(model, prompt) {
  const t0 = Date.now();
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { authorization: "Bearer " + KEY, "content-type": "application/json" },
      body: JSON.stringify({ model, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: prompt }],
        max_completion_tokens: 2000, reasoning_effort: "low", response_format: { type: "json_object" } }),
    });
    if (r.status === 429 || r.status >= 500) { await new Promise((s) => setTimeout(s, 2000 * (attempt + 1))); continue; }
    const j = await r.json();
    if (!r.ok) return { err: JSON.stringify(j).slice(0, 300), ms: Date.now() - t0 };
    const text = j.choices?.[0]?.message?.content || "";
    let out = {}; try { out = JSON.parse(text.match(/\{[\s\S]*\}/)[0]); } catch {}
    const u = j.usage || {};
    return { out, ms: Date.now() - t0, inTok: u.prompt_tokens || 0, cached: u.prompt_tokens_details?.cached_tokens || 0,
      outTok: u.completion_tokens || 0, reasonTok: u.completion_tokens_details?.reasoning_tokens || 0 };
  }
  return { err: "retry_exhausted", ms: Date.now() - t0 };
}

const results = [];
const jobs = [];
for (const c of cases.ask) for (const m of MODELS) for (let k = 0; k < REPEAT; k++) jobs.push({ kind: "ask", c, m, k });
for (const c of cases.judge) for (const m of MODELS) for (let k = 0; k < REPEAT; k++) jobs.push({ kind: "judge", c, m, k });
let idx = 0;
async function worker() {
  while (idx < jobs.length) {
    const j = jobs[idx++];
    const p = PUZZLES.find((x) => x.id === j.c.id);
    const prompt = j.kind === "ask" ? prompts.ask(p, { q: j.c.q, log: [] }) : prompts.judge(p, { answer: j.c.answer, log: [] });
    const r = await call(j.m, prompt);
    const got = r.out ? String(j.kind === "ask" ? r.out.a : r.out.r || "").toLowerCase() : "";
    results.push({ kind: j.kind, id: j.c.id, text: j.c.q || j.c.answer, type: j.c.type, accept: j.c.accept, model: j.m, rep: j.k,
      got, note: r.out ? (r.out.note || r.out.comment || "") : "", ok: j.c.accept.includes(got), ...r, out: undefined });
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
fs.mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
fs.writeFileSync(new URL("./out/results.json", import.meta.url), JSON.stringify(results, null, 1));

// 集計
const lines = ["# AI判定テスト結果", "", `モデル: ${MODELS.join(" / ")}　繰り返し: ${REPEAT}回`, ""];
for (const kind of ["ask", "judge"]) {
  lines.push(`## ${kind === "ask" ? "質問への回答" : "解答の判定"}`, "", "| モデル | 正解率 | 2回とも同じ答え | 平均応答 | 平均入力tok | 平均出力tok(うち思考) | 1回あたり費用 |", "|---|---|---|---|---|---|---|");
  for (const m of MODELS) {
    const rs = results.filter((r) => r.kind === kind && r.model === m && !r.err);
    const okRate = rs.filter((r) => r.ok).length / rs.length;
    const groups = {}; rs.forEach((r) => (groups[r.text] ||= []).push(r.got));
    const cons = Object.values(groups).filter((g) => new Set(g).size === 1).length / Object.keys(groups).length;
    const avg = (f) => rs.reduce((a, r) => a + f(r), 0) / rs.length;
    const [pi, po] = PRICE[m] || [0, 0];
    const cost = avg((r) => ((r.inTok - r.cached) * pi + r.cached * pi * 0.1 + r.outTok * po) / 1e6);
    lines.push(`| ${m} | ${(okRate * 100).toFixed(1)}% (${rs.filter((r) => r.ok).length}/${rs.length}) | ${(cons * 100).toFixed(0)}% | ${(avg((r) => r.ms) / 1000).toFixed(2)}秒 | ${avg((r) => r.inTok).toFixed(0)} | ${avg((r) => r.outTok).toFixed(0)}(${avg((r) => r.reasonTok).toFixed(0)}) | $${cost.toFixed(5)} |`);
  }
  lines.push("");
  lines.push("### 種類別の正解率", "", "| 種類 | " + MODELS.join(" | ") + " |", "|---|" + MODELS.map(() => "---").join("|") + "|");
  const types = [...new Set(results.filter((r) => r.kind === kind).map((r) => r.type))];
  for (const t of types) lines.push(`| ${t} | ` + MODELS.map((m) => { const rs = results.filter((r) => r.kind === kind && r.model === m && r.type === t && !r.err); return `${rs.filter((r) => r.ok).length}/${rs.length}`; }).join(" | ") + " |");
  lines.push("", "### まちがえた・ぶれたケース", "", "| 問題 | 入力 | 期待 | " + MODELS.join(" | ") + " |", "|---|---|---|" + MODELS.map(() => "---").join("|") + "|");
  const texts = [...new Set(results.filter((r) => r.kind === kind).map((r) => r.text))];
  for (const tx of texts) {
    const rs = results.filter((r) => r.kind === kind && r.text === tx);
    if (rs.every((r) => r.ok)) continue;
    lines.push(`| ${rs[0].id} | ${tx} | ${rs[0].accept.join("/")} | ` + MODELS.map((m) => rs.filter((r) => r.model === m).map((r) => (r.ok ? "" : "✗") + (r.got || r.err || "?")).join(", ")).join(" | ") + " |");
  }
  lines.push("");
}
const errs = results.filter((r) => r.err);
if (errs.length) lines.push(`エラー: ${errs.length}件（例: ${errs[0].err}）`);
fs.writeFileSync(new URL("./out/summary.md", import.meta.url), lines.join("\n"));
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n"));
console.log(lines.join("\n"));
