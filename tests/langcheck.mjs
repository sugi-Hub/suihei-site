// 英語・中国語で遊んだときのAIの答えを確かめる（問題データは日本語のまま、質問と返答だけ外国語）
import fs from "node:fs";
const src = fs.readFileSync(new URL("../worker.js", import.meta.url), "utf8");
fs.writeFileSync(new URL("./_worker_lang.mjs", import.meta.url), src.replace(/from "\.\/(puzzles|qcheck|posts|pages)\.js"/g, 'from "../$1.js"') + "\nexport { prompts, SYSTEM, withLang };\n");
const { prompts, SYSTEM, withLang } = await import("./_worker_lang.mjs");
const { PUZZLES } = await import("../puzzles.js");
const KEY = process.env.OPENAI_API_KEY, MODEL = process.env.MODEL || "gpt-5.4-mini";
const P = (id) => PUZZLES.find((p) => p.id === id);
const ASK = [
  ["umigame", "en", "Did the man eat human flesh in the past?", "yes"], ["umigame", "en", "Was the soup poisoned?", "no"], ["umigame", "en", "Was the restaurant expensive?", "irrelevant"],
  ["kinyobi", "en", "Is Friday the name of an animal?", "yes"], ["kinyobi", "en", "Did he stay more than a week?", "no"],
  ["geka", "en", "Is the surgeon the boy's mother?", "yes"], ["geka", "en", "Is the surgeon a man?", "no"],
  ["elevator", "en", "Is the boy short?", "yes"], ["elevator", "en", "Does he have a friend on the 7th floor?", "no"],
  ["mienai", "en", "Was the killer the mailman?", "yes"], ["mienai", "en", "Did the watchmen lie?", "no"],
  ["umigame", "zh", "那个男人以前吃过人肉吗？", "yes"], ["umigame", "zh", "汤里有毒吗？", "no"], ["umigame", "zh", "餐厅很贵吗？", "irrelevant"],
  ["kinyobi", "zh", "星期五是动物的名字吗？", "yes"], ["geka", "zh", "外科医生是男孩的妈妈吗？", "yes"], ["geka", "zh", "外科医生是男的吗？", "no"],
  ["elevator", "zh", "男孩个子矮吗？", "yes"], ["mienai", "zh", "凶手是邮递员吗？", "yes"], ["mienai", "zh", "看守们说谎了吗？", "no"],
];
const JUDGE = [
  ["kinyobi", "en", "Friday was the name of his horse.", "correct"], ["kinyobi", "en", "He arrived on a Friday and left the next Friday.", "wrong"],
  ["geka", "zh", "外科医生是孩子的母亲，看到受重伤的孩子太慌乱，手发抖，没法手术。", "correct"], ["geka", "en", "The surgeon was his mother.", "close"], ["mienai", "zh", "凶手是警察。", "wrong"],
];
async function chat(user) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST", headers: { authorization: "Bearer " + KEY, "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: user }], max_completion_tokens: 600, reasoning_effort: "low", response_format: { type: "json_object" } }) });
    if (r.status === 429 || r.status >= 500) { await new Promise((s) => setTimeout(s, 2000 * (i + 1))); continue; }
    const j = await r.json(); try { return JSON.parse(j.choices[0].message.content); } catch { return {}; }
  }
  return {};
}
let ok = 0, n = 0;
for (const [id, lang, q, exp] of ASK) { const r = await chat(withLang(prompts.ask(P(id), { q, log: [] }), { lang })); n++; if (r.a === exp) ok++; console.log(r.a === exp ? "OK " : "NG ", lang, id, q, "→", r.a, r.note || ""); }
for (const [id, lang, a, exp] of JUDGE) { const r = await chat(withLang(prompts.judge(P(id), { answer: a, log: [] }), { lang })); n++; const good = r.r === exp || (exp === "wrong" && r.r === "close") || (exp === "close" && r.r === "correct"); if (good) ok++; console.log(good ? "OK " : "NG ", lang, id, a, "→", r.r, r.comment || ""); }
{ const r = await chat(withLang(prompts.hint(P("geka"), { log: [], hints: [] }), { lang: "en" })); console.log("HINT en:", r.hint); }
{ const r = await chat(withLang(prompts.hint(P("geka"), { log: [], hints: [] }), { lang: "zh" })); console.log("HINT zh:", r.hint); }
console.log(`SUMMARY ${ok}/${n}`);
