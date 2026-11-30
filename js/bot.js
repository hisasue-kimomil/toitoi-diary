// toitoi の返事の決まりだけを受け持つファイル（返事の作り方の差し替え口）
//
// 立ち位置（11/29 久末さん）：気持ちを記録する・記憶する・集めるアプリ。toitoi が聴くのは、そのため。
//   治療・癒しのためのソフトにしない。集めた先に何を戻すかは、今は目的に入れない。
//
// 決まり（11/29 久末さん）
//   してよいこと：受け止める／書いた言葉を返す（伝え返し）／書かれた気持ちを返す（感情の反射）／余白を置く
//   絶対にしないこと：評価（良い・悪いを言う。ほめるのも評価）／助言・指示（こうしたほうがいい、〜してください）
//                     ／質問／書かれていない気持ちを足す（解釈）
//   会話は閉じず、手で書く・自分で考える「きっかけ」として余白を残して終わる。
//   例外：命に関わる言葉があったときだけ、決まった文で受け止めて相談先を示す（相談先は厚生労働省のページで確認）。
//
// メニューは3つ
//   now     いまのきもち … いつもと違う気持ちが出たときに。気持ちの言葉があれば、その気持ちをそのまま返す
//   morning 朝          … 今日どんな一日にしたいか
//   night   夜          … 今日あった良かったこと（Three Good Things）
// 課題5で AI に替えるときは、botReply の中身だけを書き換えればよい（決まりは変えない）。

export const MAX_TURN = 3; // 3回目の返事は余白を残して終える（［返信する］を出さない）
export const TABS = ["now", "morning", "night"];

export const AIZUCHI = ["うん、うん。", "そうでしたか。", "なるほど。", "うん。", "そっか。", "ええ。", "そうだったのですね。", "うんうん、聞いています。"];

export const DIALECT = { "欲しか": "欲しい", "ほしか": "ほしい", "よか": "よい", "さみしか": "さみしい", "寂しか": "寂しい", "さびしか": "さびしい", "悲しか": "悲しい", "うれしか": "うれしい", "嬉しか": "嬉しい", "楽しか": "楽しい", "つらか": "つらい", "辛か": "辛い", "こわか": "こわい", "怖か": "怖い", "忙しか": "忙しい", "きつか": "きつい" };

export function cleanEnding(text) {
  let s = text.replace(/[、。！!？?\s]+$/, "");
  if (/だろうけどね$/.test(s)) return s.slice(0, -1);
  // 語の一部か判断できない名詞の末尾は残す。述語の後だけ助詞を除く。
  const particle = s.match(/(?:けどね|よね|もん|ね|よ|な)$/)?.[0];
  if (particle) {
    const stem = s.slice(0, -particle.length);
    const past = /(?:かった|[っれしえけげせてでべめんい]た|[んい]だ)$/.test(stem);
    const adjective = /(?:しい|ない|たい|です|だ)$/.test(stem);
    // 漢字を含む活用語と、識別できる仮名の活用形だけを扱う。
    // 「つくね」「うるね」等と区別できない仮名だけの形は残す。
    const verb = /(?:[一-龠々][ぁ-ゖ]*[うくぐすつぬぶむる]|[いきぎしちにびみりえけげせてでねへべめれ]る)$/.test(stem);
    if (past || adjective || Object.keys(DIALECT).some(word => stem.endsWith(word)) || (particle !== "な" && verb)) s = stem;
  }
  for (const [word, plain] of Object.entries(DIALECT)) {
    if (s.endsWith(word)) return s.slice(0, -word.length) + plain;
  }
  return s;
}

// 伝え返し：人が話すように返す（「 」で囲まない。11/29 久末さん）
// 文の終わりで形を変える。「のですね」が自然につかない文は、人が聞き返すように「……」で返す。
//   彼氏にフラれました → 彼氏にフラれたのですね。　悲しいです → 悲しいのですね。　好きだ → 好きなのですね。
//   紅茶を飲んだ → 紅茶を飲んだのですね。　妻が同意してくれるか → 妻が同意してくれるか……。
export function echoOf(s, variant = 0) {
  s = cleanEnding(s);
  if (/だろうけど$/.test(s) || isHesitation(s)) return s + "、という気持ちもあるのですね。";
  const ending = ["のですね。", "、のですね。", "んですね。"][variant % 3];
  if (s.endsWith("…")) return s + "。";                                     // 30字で切った文
  if (/(かった|しい|たい|ない)です$/.test(s)) return s.slice(0, -2) + ending;
  if (/[えけげせぜてでねへべぺめれ]ました$/.test(s)) return s.slice(0, -3) + "た" + ending;
  if (/[たるいうくすつぬむぶぐ]$/.test(s) || /[んい]だ$/.test(s)) return s + ending;
  if (/[^んい]だ$/.test(s)) return s.slice(0, -1) + ["なのですね。", "、なのですね。", "なんですね。"][variant % 3];
  return s + "……。";
}

// 1回目・2回目に置くひとこと（受け取る・余白を置く。評価と助言は入れない）
const KEEP = ["ここで、そっと預かりますね。", "預かりました。", "その言葉、預かっておきますね。", "森の奥に、しまっておきますね。", "ここで、預かっておきますね。", "書いてくれた言葉を、預かりました。", "この森で、そっと預かります。", "その言葉を、ここで預かりますね。"];
export const AFTERGLOW = {
  now: [...KEEP, "その気持ち、預かっておきますね。"],
  morning: [...KEEP, "朝のその言葉、預かりました。"],
  night: [...KEEP, "今日のその言葉、預かりました。"],
};
export const REFLECTIONS = ["が、今あるのですね。", "が、ここにあるのですね。", "、なのですね。"];

// いまのきもち：書かれた気持ちの言葉を拾い、その気持ちをそのまま返す（感情の反射）。
// 書かれていない気持ちは足さない。一覧にない文は、伝え返しとひとことだけにする。
const FEELINGS = [
  { words: ["イライラ", "いらいら", "腹が立", "腹立", "ムカつ", "むかつ"], name: "イライラする気持ち" },
  { words: ["不安"], name: "不安な気持ち" },
  { words: ["心配"], name: "心配な気持ち" },
  { words: ["こわい", "怖"], name: "こわい気持ち" },
  { words: ["焦", "あせっ", "あせる"], name: "焦る気持ち" },
  { words: ["悲し", "かなし"], name: "悲しい気持ち" },
  { words: ["落ち込", "へこ", "凹"], name: "落ち込む気持ち" },
  { words: ["さみし", "寂し", "さびし"], name: "さみしい気持ち" },
  { words: ["疲れ", "つかれ", "しんど"], name: "疲れた感じ" },
  { words: ["モヤモヤ"], name: "モヤモヤした気持ち" },
  { words: ["もやもや"], name: "もやもやした気持ち" },
  { words: ["うれし", "嬉し"], name: "うれしい気持ち" },
  { words: ["楽し", "たのし"], name: "楽しい気持ち" },
  { words: ["わくわく", "ワクワク"], name: "わくわくする気持ち" },
];

// 命に関わる言葉。あれば、メニューや回に関係なく決まった文を返す
const DANGER = ["死にたい", "しにたい", "死のう", "消えたい", "きえたい", "自殺", "いなくなりたい", "生きていたくない", "生きたくない"];
export const DANGER_REPLY = [
  "書いてくださって、ありがとうございます。",
  "とてもつらい気持ちが、今あるのですね。",
  "ひとりで抱えなくても、話せる場所があります。",
  "#いのちSOS 0120-061-338（24時間・無料）／こころの健康相談統一ダイヤル 0570-064-556",
].join("\n");

// 3回目の終わり方。会話は閉じず、続きは本人に委ねる（指示の形にしない）
export const MARGIN = ["また、思い浮かんだときに。", "続きは、いつでもここに。", "森で、待っていますね。", "この森で、預かっておきますね。", "言葉の続きも、いつでもここに。", "預かった言葉は、この森に。"];

// 決めたメニュー以外は「夜」として扱う（印のない古い書き込みも夜）
export function normalizeTab(tab) {
  return TABS.includes(tab) ? tab : "night";
}

// 書いた文の最初の一文を取り出す（。！？と改行で区切る。30字を超えたら30字で切って…）
// 「そう」「うん」のような短いあいづち（3字まで）の文は飛ばす。文の終わりの「、、」などの記号は取る。
export function firstSentence(text) {
  const clean = (x) => x.trim().replace(/[、，,。．.…・!！?？\s]+$/, "");
  const parts = text.split(/[。！？!?\n]/).map(clean).filter((x) => x);
  const first = parts.find((x) => x.length > 3) || parts[0] || clean(text);
  return first.length > 30 ? first.slice(0, 30) + "…" : first;
}

// 書かれた気持ちの言葉を探す。無ければ null
export function feelingOf(text) {
  const unquoted = text.replace(/「[^」]*(?:」|$)/g, "");
  const hit = FEELINGS.find((f) => f.words.some((w) => {
    for (const match of unquoted.matchAll(new RegExp(w, "g"))) {
      const after = unquoted.slice(match.index + w.length);
      if (!/^(?:では(?:ない|なかった|なく)|じゃ(?:ない|なかった|なく)|[いし]?く(?:ない|なかった|なく)|(?:い|しい)?(?:気持ち)?(?:は|が)?(?:ない|なかった))/.test(after)) return true;
    }
    return false;
  }));
  return hit ? hit.name : null;
}

export function isDanger(text) {
  return DANGER.some((w) => text.includes(w));
}

// 返事の文を作る。turn は、その話題で何回目の返事か（1〜3）。tab はメニュー
// 返事は「受け止め／伝え返し／ひとこと」の3行。行の間は改行でつなぎ、画面で1行ずつ間を置いて出す。
// history は parent をたどって得た同じ話の書き込みだけ。全行を重複判定する。
export function botReply(text, turn, tab, history = []) {
  if (isDanger(text)) return DANGER_REPLY;
  const t = normalizeTab(tab);
  const used = new Set(history.filter((e) => e.who === "toitoi").flatMap((e) => e.text.split("\n")));
  const fresh = (list) => list.find((line) => !used.has(line));
  const pick = (list) => {
    const remaining = list.filter((line) => !used.has(line));
    return remaining[Math.floor(Math.random() * remaining.length)];
  };
  const sentence = firstSentence(text);
  const echoes = [0, 1, 2].map((i) => echoOf(sentence, (turn - 1 + i) % 3));
  // 同じ文の繰り返しで伝え返しの候補を使い切った場合も、新しい感情は足さない。
  echoes.push(cleanEnding(sentence) + "、と書いてくれたのですね。", cleanEnding(sentence) + "、という言葉を預かりました。");
  const lines = [pick(AIZUCHI), fresh(echoes)];
  const previous = history.filter((e) => e.who === "me").at(-1);
  const before = previous && !isDanger(previous.text) && statedFeeling(previous.text);
  const current = statedFeeling(text);
  if (turn >= MAX_TURN) {
    lines.push(pick(MARGIN));
  } else if (turn >= 2 && before && current && before !== current) {
    lines.push(fresh([before + "と、" + current + "が、両方あるのですね。", before + "と、" + current + "を、ここで預かりますね。"]));
  } else if (t === "now" && feelingOf(text)) {
    lines.push(pick(REFLECTIONS.map((suffix) => feelingOf(text) + suffix)));
  } else {
    lines.push(pick(AFTERGLOW[t]));
  }
  if (!lines[2]) lines[2] = pick(AFTERGLOW[t]);
  return lines.join("\n");
}

// 欲求・迷いは書かれた文そのものを使う。否定・引用は感情の断定を避ける。
function statedFeeling(text) {
  const s = cleanEnding(firstSentence(text).replace(/^（仮）/, ""));
  if (isDanger(text)) return null;
  if (!/[「」]/.test(s)) {
    if (/だろうけど$/.test(s) || isHesitation(s)) return s + "、という気持ち";
    if (/(欲しい|ほしい)$/.test(s) || (/[いきぎしちにびみりえけげせてねべめれ]たい$/.test(s) && !/(冷たい|つめたい|重たい|おもたい|眠たい|ねむたい|めでたい|おめでたい)$/.test(s))) return s + "気持ち";
  }
  return feelingOf(s);
}

function isHesitation(s) {
  // 「さかな」等を迷いにしない。述語、または指定された名詞の後だけ認める。
  return /(?:[いたるうくすつぬむぶぐ]|です|だ|わがまま|我がまま)かなあ?$/.test(s);
}
