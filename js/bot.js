// toitoi の返事の決まりだけを受け持つファイル（返事の作り方の差し替え口）
// 決まり：① 受け止める → ② 書いた最初の一文を「 」で返す（伝え返し）→ ③ 余韻をひとこと残す（問わない）
// 返事をしなくてもよいように、問いかけはしない（11/29 久末さん「しつこく感じる人もいるかも」）。
// 会話を閉じず、手で書く・自分で考える「きっかけ」として余白を残して終わる（11/29 久末さん）。
// 課題5で AI に替えるときは、botReply の中身だけを書き換えればよい。

export const MAX_TURN = 3; // 3回目の返事は余白を残して終える（［返信する］を出さない）

const AIZUCHI = ["そうでしたか。", "なるほど。", "うんうん。"];

// 余韻のひとこと。何回目の返事かで選ぶ候補を変える
const AFTERGLOW = {
  1: ["いい時間でしたね。", "書き残してくれて、うれしいです。", "その時間が、ここに残りましたね。"],
  2: ["その感じ、伝わってきました。", "ゆっくり味わえましたね。", "そのときの様子が浮かびました。"],
};

// 3回目の終わり方。会話は閉じず、続きは本人に委ねる
const MARGIN = ["続きは、ご自分のペースで。", "また、思い浮かんだときに。", "ここから先は、ゆっくり味わってください。"];

// 候補の中から1つ、でたらめに選ぶ
function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// 書いた文の最初の一文を取り出す（。！？と改行で区切る。30字を超えたら30字で切って…）
export function firstSentence(text) {
  const first = text.split(/[。！？!?\n]/)[0].trim() || text.trim();
  return first.length > 30 ? first.slice(0, 30) + "…" : first;
}

// 返事の文を作る。turn は、その話題で何回目の返事か（1〜3）
export function botReply(text, turn) {
  const echo = "「" + firstSentence(text) + "」のですね。";
  if (turn >= MAX_TURN) {
    return pick(AIZUCHI) + echo + pick(MARGIN);
  }
  return pick(AIZUCHI) + echo + pick(AFTERGLOW[turn]);
}
