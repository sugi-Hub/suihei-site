/* はい・いいえで答えられない質問（「なぜ」「誰が」などの疑問詞、「答えを教えて」など）を見分ける。
 * 画面（index.html）とサーバー（worker.js）の両方で使う。AIに送る前に弾いて、回数と費用を節約する。 */
export function openQuestion(q, lang = "ja") {
  if (lang === "en") return openEn(q);
  if (lang === "zh") return openZh(q);
  const s = String(q || "").replace(/\s+/g, "");
  if (!s) return false;
  // 「何か」「誰か」「どこか」「いつか」「どれか」「なんか」などは「はい・いいえ」で答えられるので除く
  const t = s
    .replace(/(何|なに|なん)とか|どうしても|(あ|こ|そ)いつ|いくらでも/g, "＿")
    .replace(/(何|なに|なん|誰|だれ|どこ|いつ|どれ|どっち|どちら)(か|も|でも)/g, "＿");
  const wh = /(なぜ|何故|なんで|何で|どうして|どうやって|どうなっ|どうし(た|て)|どういう|どんな|どのよう|どの(くらい|ぐらい)?|何を|何が|何の|何に|何と|何色|何人|何回|何歳|何時|何年|何日|何個|何匹|何本|なにを|なにが|なにに|なんの|なんて|誰が|誰を|誰に|誰の|誰と|だれが|だれを|だれに|だれの|いつ|どこ|どれ|どっち|どちら|いくつ|いくら)/;
  const ask = /(教えて|おしえて|答えは|こたえは|真相は|正解は|ヒントちょうだい|って何|とは[?？]?$|は何[?？]?$|はなに[?？]?$|はなん[?？]?$)/;
  return wh.test(t) || ask.test(t);
}

// 英語：Why / How / Who / What / When / Where / Which で始まる質問、答えを求める文
function openEn(q) {
  const s = String(q || "").trim().toLowerCase();
  if (!s) return false;
  return /^(why|how|who|whom|whose|what|when|where|which)\b/.test(s) && !/^(what if|how about)\b/.test(s)
    || /(tell me|what('s| is) the (answer|truth)|give me (a |the )?(hint|answer))/.test(s);
}
// 中国語：为什么・怎么・谁・什么・哪・几・多少 など（文末が「吗」なら はい・いいえ の質問なので除く）
function openZh(q) {
  const s = String(q || "").replace(/\s+/g, "");
  if (!s) return false;
  if (/[吗嗎][?？]?$/.test(s)) return /(告诉我|告訴我)/.test(s);
  return /(为什么|為什麼|为何|為何|怎么|怎麼|怎样|怎樣|如何|谁|誰|什么|什麼|哪|几个|幾個|多少|多久|何时|何時)/.test(s)
    || /(告诉我|告訴我|答案是|真相是)/.test(s);
}

export const OPEN_Q = {
  ja: "「なぜ」「誰が」などの質問には答えられません。「〜だから？」「〜が犯人？」のように、はい・いいえで答えられる形にしてみてください。",
  en: "I can't answer \"why\" or \"who\" questions. Try asking something I can answer with yes or no, like \"Was it because…?\" or \"Was the culprit…?\"",
  zh: "无法回答“为什么”“是谁”这类问题。请改成能用“是”或“否”回答的问法，例如“是因为……吗？”“犯人是……吗？”",
};
export const OPEN_Q_MSG = "「なぜ」「誰が」などの質問には答えられません。「〜だから？」「〜が犯人？」のように、はい・いいえで答えられる形にしてみてください。";
