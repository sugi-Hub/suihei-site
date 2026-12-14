// 問題の表示用の文章（題名・分類・問題文・真相・ヒント）を英語・中国語に訳し、
// 訳した問題が「その言語でも謎として成り立つか」を別のAIが点検する（GitHub Actions から実行）
// 出力：i18n/en.json・i18n/zh.json（訳）、i18n/review.json（点検結果）
import fs from "node:fs";
const { PUZZLES } = await import("../puzzles.js");
const KEY = process.env.OPENAI_API_KEY, MODEL = process.env.MODEL || "gpt-5.4-mini";
const ONLY = (process.env.IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
const LANGS = (process.env.LANGS || "en,zh").split(",");
const targets = ONLY.length ? PUZZLES.filter((p) => ONLY.includes(p.id)) : PUZZLES;
const NAME = { en: "English", zh: "Simplified Chinese (简体中文)" };
const load = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; } };

async function chat(system, user) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST",
      headers: { authorization: "Bearer " + KEY, "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, messages: [{ role: "system", content: system }, { role: "user", content: user }],
        max_completion_tokens: 4000, reasoning_effort: "low", response_format: { type: "json_object" } }) });
    if (r.status === 429 || r.status >= 500) { await new Promise((s) => setTimeout(s, 3000 * (i + 1))); continue; }
    const j = await r.json(); if (!r.ok) return { err: JSON.stringify(j).slice(0, 200) };
    try { return JSON.parse((j.choices[0].message.content || "").match(/\{[\s\S]*\}/)[0]); } catch { return { err: "parse" }; }
  }
  return { err: "retry" };
}
const src = (p) => JSON.stringify({ title: p.title, cat: p.cat, story: p.story, truth: p.truth, hints: p.hints }, null, 1);

const TR_SYS = "You are a professional literary translator of lateral-thinking puzzles (situation puzzles). Output JSON only.";
const trPrompt = (p, lang) => `Translate this Japanese lateral-thinking puzzle into natural ${NAME[lang]} for players of a puzzle website.
Rules:
- Keep every clue and fact exactly; do not add or remove information. The story must stay mysterious and must not reveal the truth.
- Write naturally, like an original puzzle written in ${NAME[lang]}. Keep it about the same length.
- "title": short book-spine title (${lang === "en" ? "max 22 characters" : "max 9 Chinese characters"}).
- "cat": short shelf category like "Records of the Sea" / "海之记录" style.
- For famous works or real events, use the established names in ${NAME[lang]} (e.g. book titles, people).
- If the puzzle depends on Japanese wordplay, Japanese writing, or a custom unknown abroad, adapt it so it still works in ${NAME[lang]} (keep the same idea), and explain in "note". If it cannot work at all, set "hide": true.
JSON: {"title":"","cat":"","story":"","truth":"","hints":["",...],"note":"","hide":false}
Japanese puzzle:
${src(p)}`;

const RV_SYS = "You are a strict editor of lateral-thinking puzzles. Output JSON only.";
const rvPrompt = (p, lang, t) => `A Japanese lateral-thinking puzzle was translated into ${NAME[lang]}. Check the translation as a native ${NAME[lang]} reader.
Check: (1) Does the translated puzzle still work logically — can a ${NAME[lang]} player reach the truth from the story through yes/no questions? (2) Wordplay, Japanese-only customs, or cultural assumptions that confuse readers? (3) Mistranslations, missing or added clues, or a story that gives away the truth? (4) Unnatural wording.
Answer in Japanese in "problems" (each under 60 characters). verdict: ok / fix / ng(cannot work in this language).
If verdict is fix, give a corrected version in "fixed" with the same fields (title, cat, story, truth, hints); otherwise "fixed": null.
JSON: {"verdict":"ok|fix|ng","problems":[],"fixed":null}
Original (Japanese): ${src(p)}
Translation (${lang}): ${JSON.stringify(t)}`;

fs.mkdirSync("i18n", { recursive: true });
const out = Object.fromEntries(LANGS.map((l) => [l, load(`i18n/${l}.json`)]));
const review = load("i18n/review.json");
const jobs = []; for (const p of targets) for (const l of LANGS) jobs.push([p, l]);
let idx = 0, done = 0;
async function work() {
  while (idx < jobs.length) {
    const [p, l] = jobs[idx++];
    let t = await chat(TR_SYS, trPrompt(p, l));
    if (t.err) { console.log("ERR tr", p.id, l, t.err); continue; }
    const rv = await chat(RV_SYS, rvPrompt(p, l, t));
    if (rv.fixed && rv.verdict === "fix") t = { ...t, ...rv.fixed, note: t.note };
    if (rv.verdict === "ng") t.hide = true;
    out[l][p.id] = { title: t.title, cat: t.cat, story: t.story, truth: t.truth, hints: t.hints, ...(t.hide ? { hide: true } : {}) };
    (review[p.id] ||= {})[l] = { verdict: rv.verdict || "error", problems: rv.problems || [], note: t.note || "" };
    if (++done % 20 === 0) { console.log("progress", done, "/", jobs.length); for (const l of LANGS) fs.writeFileSync(`i18n/${l}.json`, JSON.stringify(out[l], null, 1)); }
  }
}
await Promise.all(Array.from({ length: 6 }, work));
for (const l of LANGS) fs.writeFileSync(`i18n/${l}.json`, JSON.stringify(out[l], null, 1));
fs.writeFileSync("i18n/review.json", JSON.stringify(review, null, 1));
const sum = {}; for (const id in review) for (const l in review[id]) { const v = review[id][l].verdict; sum[l + ":" + v] = (sum[l + ":" + v] || 0) + 1; }
console.log("SUMMARY", JSON.stringify(sum));
for (const id in review) for (const l in review[id]) if (review[id][l].verdict !== "ok") console.log("REVIEW", id, l, review[id][l].verdict, review[id][l].problems.join(" / "), "|", review[id][l].note);
