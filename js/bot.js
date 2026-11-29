// toitoi の返事の決まりだけを受け持つファイル（返事の作り方の差し替え口）
// 決まり：① 受け止める → ② 書いた最初の一文を「 」で返す → ③ 一つだけ問う
// 課題5で AI に替えるときは、botReply の中身だけを書き換えればよい。

export const MAX_TURN = 3; // 3回目の返事は問わずにお礼で閉じる

const AIZUCHI = ["そうでしたか。", "なるほど。", "うんうん。"];

const QUESTIONS = {
  1: "そのとき、どんな気持ちになりましたか。",
  2: "よければ、そのときの様子をもう少し聞かせてください。",
};

const THANKS = "聞かせてくださって、ありがとうございます。";

// 書いた文の最初の一文を取り出す（。！？と改行で区切る。30字を超えたら30字で切って…）
export function firstSentence(text) {
  const first = text.split(/[。！？!?\n]/)[0].trim() || text.trim();
  return first.length > 30 ? first.slice(0, 30) + "…" : first;
}

// 返事の文を作る。turn は、その話題で何回目の返事か（1〜3）
export function botReply(text, turn) {
  const aizuchi = AIZUCHI[Math.floor(Math.random() * AIZUCHI.length)];
  const echo = "「" + firstSentence(text) + "」のですね。";
  if (turn >= MAX_TURN) {
    return aizuchi + echo + THANKS;
  }
  return aizuchi + echo + QUESTIONS[turn];
}
