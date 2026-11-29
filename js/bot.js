// toitoi の返事の決まりだけを受け持つファイル（返事の作り方の差し替え口）
//
// 決まり（11/29 久末さん。傾聴の考え方はロジャーの資料による）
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

const AIZUCHI = ["うん、うん。", "そうでしたか。", "なるほど。"];

// 伝え返し：人が話すように「〜のですね」と返す（「 」で囲まない。11/29 久末さん）
// 文の終わりで形を変える：動詞・形容詞で終わる → そのまま「のですね」／「好きだ」のような「だ」→ 「なのですね」／それ以外 → 「 」で囲む
function echoOf(s) {
  if (/[たるいうくすつぬむぶぐ]$/.test(s) || /[んい]だ$/.test(s)) return s + "のですね。"; // 飲んだ・泳いだ も動詞
  if (/だ$/.test(s)) return s.slice(0, -1) + "なのですね。";
  return "「" + s + "」なのですね。";
}

// 1回目・2回目に置くひとこと（受け取る・余白を置く。評価と助言は入れない）
const AFTERGLOW = {
  night: {
    1: ["その時間が、ここに残りましたね。", "そのときの様子が浮かびました。", "ここに置いておきますね。"],
    2: ["その感じ、伝わってきました。", "そのときの様子が、もう少し浮かびました。", "受け取りました。"],
  },
  morning: {
    1: ["今日の小さな目印が、ここに残りましたね。", "朝のその気持ち、受け取りました。", "ここに置いておきますね。"],
    2: ["その感じ、伝わってきました。", "受け取りました。", "ここに置いておきますね。"],
  },
  now: {
    1: ["その気持ち、ここに置いておきますね。", "そういう気持ちが、今あるのですね。", "受け取りました。"],
    2: ["その感じ、伝わってきました。", "受け取りました。", "ここに置いておきますね。"],
  },
};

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
const MARGIN = ["また、思い浮かんだときに。", "続きは、いつでもここに。", "ここに置いておきますね。"];

// 候補の中から1つ、でたらめに選ぶ
function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// 決めたメニュー以外は「夜」として扱う（印のない古い書き込みも夜）
export function normalizeTab(tab) {
  return TABS.includes(tab) ? tab : "night";
}

// 書いた文の最初の一文を取り出す（。！？と改行で区切る。30字を超えたら30字で切って…）
export function firstSentence(text) {
  const first = text.split(/[。！？!?\n]/)[0].trim() || text.trim();
  return first.length > 30 ? first.slice(0, 30) + "…" : first;
}

// 書かれた気持ちの言葉を探す。無ければ null
export function feelingOf(text) {
  const hit = FEELINGS.find((f) => f.words.some((w) => text.includes(w)));
  return hit ? hit.name : null;
}

export function isDanger(text) {
  return DANGER.some((w) => text.includes(w));
}

// 返事の文を作る。turn は、その話題で何回目の返事か（1〜3）。tab はメニュー
// 返事は「受け止め／伝え返し／ひとこと」の3行。行の間は改行でつなぎ、画面で1行ずつ間を置いて出す。
export function botReply(text, turn, tab) {
  if (isDanger(text)) return DANGER_REPLY;
  const t = normalizeTab(tab);
  const lines = [pick(AIZUCHI), echoOf(firstSentence(text))];
  if (turn >= MAX_TURN) {
    lines.push(pick(MARGIN));
  } else if (t === "now" && feelingOf(text)) {
    lines.push(feelingOf(text) + "が、今あるのですね。");
  } else {
    lines.push(pick(AFTERGLOW[t][turn]));
  }
  return lines.join("\n");
}
