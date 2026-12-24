/*
 * 解答判定のコメントが真相をばらしていないかを確かめる（不正解・惜しいときだけ使う）
 * ・真相にだけ出てくる言葉（状況文・プレイヤーの解答・質問ログに出ていない言葉）がコメントに入っていたら「ばらしている」とみなす
 * ・日本語は漢字・カタカナの2文字の並び、中国語は漢字の2文字の並び、英語は4文字以上の単語で比べる
 * ・ばらしていたら、答えに触れない決まり文句に差しかえる
 */

const JA_STOP = new Set(["理由", "核心", "要点", "真相", "説明", "部分", "方向", "正体", "関係", "原因", "状況", "人物", "意味", "必要", "一歩", "解答", "視点", "発想", "着眼", "具体", "大事", "重要", "肝心", "注目", "問題", "情報", "内容", "仕組", "目的", "行動", "動機", "事情", "前提", "観点", "最後", "最初", "本当", "全体", "一部", "決定", "決め", "考え", "見直", "整理", "正解", "不足", "惜し", "近い", "方法", "手段", "結果", "場所", "時間", "相手", "自分"]);
const ZH_STOP = new Set(["原因", "解释", "关键", "核心", "要点", "真相", "说明", "部分", "方向", "身份", "关系", "情况", "人物", "意思", "需要", "一步", "答案", "角度", "思路", "具体", "重要", "注意", "问题", "信息", "内容", "目的", "行为", "动机", "前提", "最后", "最初", "真正", "整体", "正确", "不足", "接近", "方法", "结果", "地方", "时间", "对方", "自己", "为什", "什么", "这个", "那个", "一个", "没有", "不是", "可以", "还是", "已经", "因为", "所以", "但是", "他们", "她们"]);
const EN_STOP = new Set(("that this with what which there their they them then than were when where have from into because about would could should only also more some each still even just being been does didn doesn wasn isn knew know think reason actually really other again after before while part missing answer close story truth people person someone something thing things very much many made make will your yours here those these over under such most into onto upon why how who whom whose come came take took give gave look looked find found tell told said says want wanted need needs left right well good great nice idea ideas point points detail details clue clues focus keep think thinking direction explain explains explanation core cause causes happened happen happens what's that's it's don't doesn't didn't isn't wasn't you're they're there's mean means meaning try again close behind quite closely consider purpose action actions situation described fit fits really behind").split(/\s+/));

const stemEn = (w) => w.replace(/'s$/, "").replace(/(iest|est|ier|er|ing|ed|ies|es|s|ly)$/, "");

function gramsJa(text) {
  const out = new Set();
  for (const run of String(text).match(/[\u4E00-\u9FFF\u3005\u30A0-\u30FF]{2,}/g) || []) for (let i = 0; i + 2 <= run.length; i++) out.add(run.slice(i, i + 2));
  return out;
}
// 日本語は1文字の漢字でも比べる（「凍る」と「凍結」のように言いかえても見つかるように）。よく使う漢字は除く
const JA_KANJI_STOP = new Set([..."人物理由核心要点真相説明部分方向正体関係原因状況意味必要一歩解答視点発想着眼具体大事重要肝心注目問題情報内容仕組目的行動動機事情前提観点最後初本当全体決定考見直整正解不足惜近方法手段結果場所時間相手自分何事物者方点所話時日前後中上下手気目言思知見行来出入合同別他今度回数先心一二三四五十百千万年月半少多長短高低小大新古良悪外内向付取立持使作変"]);
function kanjiJa(text) { return new Set(String(text).match(/[\u4E00-\u9FFF]/g) || []); }
// 中国語で、どの文にも出てくる字（助詞・指示語など）を含む並びは比べない
const ZH_FUNC = /[的了们这那里么是在有不也就都和与把被给让为着过个得地吗呢吧啊很还又再一后下点样故事些]/;
function gramsZh(text) {
  const out = new Set();
  for (const run of String(text).match(/[\u4E00-\u9FFF]{2,}/g) || []) for (let i = 0; i + 2 <= run.length; i++) { const w = run.slice(i, i + 2); if (!ZH_FUNC.test(w)) out.add(w); }
  return out;
}
function wordsEn(text) {
  return new Set((String(text).toLowerCase().match(/[a-z][a-z'-]{3,}/g) || []).map(stemEn));
}

// secret: 真相など明かしてはいけない文章 / safe: プレイヤーがすでに知っている文章 → ばらしている言葉の一覧（空ならOK）
export function leakedWords(comment, lang, secret, safe) {
  if (lang === "en") {
    const s = wordsEn(secret), ok = wordsEn(safe), stop = new Set([...EN_STOP].map(stemEn));
    return [...wordsEn(comment)].filter((w) => s.has(w) && !ok.has(w) && !stop.has(w));
  }
  const g = lang === "zh" ? gramsZh : gramsJa, stop = lang === "zh" ? ZH_STOP : JA_STOP;
  const s = g(secret), ok = g(safe);
  const out = [...g(comment)].filter((w) => s.has(w) && !ok.has(w) && !stop.has(w));
  if (lang !== "zh") {
    const ks = kanjiJa(secret), kok = kanjiJa(safe);
    for (const k of kanjiJa(comment)) if (ks.has(k) && !kok.has(k) && !JA_KANJI_STOP.has(k) && !out.some((w) => w.includes(k))) out.push(k);
  }
  return out;
}

export const SAFE_COMMENT = {
  ja: { close: "方向は合っています。いちばん大事な部分をもう一歩考えてみましょう。", wrong: "真相とは別の方向のようです。状況をもう一度見直してみましょう。" },
  en: { close: "You're on the right track. Think one step further about the key part.", wrong: "That seems to be a different direction. Take another look at the story." },
  zh: { close: "方向是对的，再想想最关键的部分。", wrong: "好像方向不太对，再看看题目的情况吧。" },
};
