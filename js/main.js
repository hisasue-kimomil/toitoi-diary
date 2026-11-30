// 画面の動きを受け持つファイル
// 「押したら送る」「届いたら吹き出しを足す」「返信する」をここで行う。
// 保存は store.js、toitoi の返事の文は bot.js に任せる。

import { addEntry, watchEntries, storeMode } from "./store.js";
import { botReply, MAX_TURN, normalizeTab } from "./bot.js";
import { pickExample } from "./examples.js";
import { SHELVES, beingSentence } from "./being.js";

const MAX_LENGTH = 200;
const KINDS = ["good", "comment", "reply"]; // 決めた種類（これ以外は good として扱う）

// メニューごとの案内と、書く欄の薄い字（11/29 久末さん）
const MENU = {
  now: { guide: "心の中に、いつもと違う気持ちが出たときに。ひとことだけでも。" },
  morning: { guide: "今日は、どんな自分でいたいですか。" },
  night: { guide: "今日あった良かったことを教えてください（1〜3つ）。" },
};
let currentTab = "now"; // いま開いているメニュー

// 返事の間（11/29 久末さん「人に傾聴してもらっているような心地よさ」）
// この画面で送った書き込みへの toitoi の返事だけ、「…」を出してから1行ずつ間を置いて出す。過去の分はすぐ出す。
const PACE = { think: 1600, gap: [1400, 1600, 1600] };  // ミリ秒。think＝「…」を出す長さ、gap＝行と行の間
const FAST = new URLSearchParams(location.search).has("fast"); // 試験のときだけ間を飛ばす（?fast）
const waitingFor = new Set();                             // 返事を間を置いて出す、自分の書き込みの番号

let replyTarget = null; // 返信先のコメント { key, turn, text }。返信中でなければ null
let sending = false;    // 送っている途中か（二重に送らないため）
const replyButtons = {}; // コメントの番号 → そのコメントの［返信する］ボタン
const replied = new Set(); // もう返信が付いたコメントの番号（1つのコメントに返信は1回まで）
const entries = new Map(); // parent の鎖から、同じ話の元の文と返事を取る
let picks = [];
let openShelf = null;
let generated = "";

function drawBeing() {
  $("#being").prop("hidden", currentTab !== "morning" || !!replyTarget);
  $("#shelves").empty();
  SHELVES.forEach((shelf, i) => {
    $("<button>").attr({ type: "button", "aria-expanded": String(openShelf === i), "aria-controls": "beingWords" })
      .text(shelf.name).on("click", () => { openShelf = openShelf === i ? null : i; drawBeing(); }).appendTo("#shelves");
  });
  $("#beingWords").empty();
  if (openShelf !== null) SHELVES[openShelf].words.forEach((word) => {
    const selected = picks.includes(word);
    $("<button>").attr({ type: "button", "aria-pressed": String(selected) })
      .prop("disabled", !selected && picks.length >= 3)
      .text((selected ? "✓ " : "") + word).on("click", () => {
        if (!selected && picks.length >= 3) return;
        const previousPicks = [...picks];
        picks = selected ? picks.filter((p) => p !== word) : [...picks, word];
        const value = $("#text").val();
        const next = beingSentence(picks);
        // 選択で作った部分だけを入れ替え、本人が書き足した部分は残す。
        const hasGenerated = generated && value.startsWith(generated);
        const rest = hasGenerated ? value.slice(generated.length) : value;
        const updated = next + (next && rest && !hasGenerated ? "\n" : "") + rest;
        if (updated.length > MAX_LENGTH) {
          picks = previousPicks;
          showNotice("書き足した文と合わせて200字を超えるため、選択を変えられませんでした。");
          return;
        }
        $("#text").val(updated);
        generated = next;
        drawBeing();
      }).appendTo("#beingWords");
  });
  $("#beingStatus").text(picks.length ? picks.length + "／3 選択中" : "");
}

function conversation(key) {
  const history = [];
  const visited = new Set();
  while (key && entries.has(key) && !visited.has(key)) {
    visited.add(key);
    const entry = entries.get(key);
    history.unshift(entry);
    key = entry.parent;
  }
  return history;
}

// ---------- 日時の文字を作る（例：2026/11/28 21:03:41） ----------
function nowText() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "/" + p(d.getMonth() + 1) + "/" + p(d.getDate()) + " "
    + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
}

// ---------- お知らせを出す ----------
function showNotice(msg) {
  $("#notice").text(msg);
}

// ---------- 吹き出しを1件足す（課題の最低限①：名前＋日時＋文を append） ----------
function render(key, e) {
  if (!e || typeof e.text !== "string") return;          // 中身の壊れたデータは出さない
  entries.set(key, e);
  const isBot = e.who === "toitoi";                       // 決めた値のときだけ toitoi として扱う
  const kind = KINDS.includes(e.kind) ? e.kind : "good";
  const turn = Number(e.turn) || 0;
  const tab = normalizeTab(e.tab);                       // 印のない古い書き込みは「夜」

  const $row = $("<div>").addClass("row").attr("data-tab", tab);
  if (tab !== currentTab) $row.hide();                   // 開いているメニューの分だけ見せる
  if (!isBot) $row.addClass("me");

  if (isBot) {
    const face = turn >= MAX_TURN ? "img/face_arigato.webp" : "img/face_unazuku.webp";
    $("<img>").addClass("av").attr({ src: face, alt: "toitoi" }).appendTo($row);
  }

  const $bub = $("<div>").addClass("bub");
  if (kind === "reply") $bub.addClass("reply");

  // 文字は全部 .text() で入れる（書かれた <b> や <script> を、文字のまま見せるため）
  const $body = $("<div>").addClass("body").appendTo($bub);
  const $meta = $("<span>").addClass("meta").text(String(e.name || "") + "　" + String(e.time || ""));

  // 名前・日時と［返信する］を付ける（toitoi の返事は、全部の行を出し終えてから）
  const finish = () => {
    $meta.appendTo($bub);
    // toitoi のコメントで、まだ閉じていないものにだけ［返信する］を付ける
    // （返信が付いたコメントには出さない。話が枝分かれしないように）
    if (isBot && kind === "comment" && turn < MAX_TURN && !replied.has(key)) {
      replyButtons[key] = $("<button>")
        .attr("type", "button")
        .addClass("rp")
        .text("返信する")
        .on("click", () => startReply(key, turn, e.text, tab))
        .appendTo($bub);
    }
    scrollToEnd();
  };

  const lines = e.text.split("\n");
  const slow = isBot && !FAST && waitingFor.delete(e.parent);
  if (!slow) {
    $body.text(e.text);
    finish();
  } else {
    // 「…」を出して間を置き、1行ずつふわっと出す
    const $think = $("<span>").addClass("think").text("…").appendTo($body);
    let wait = PACE.think;
    lines.forEach((line, i) => {
      setTimeout(() => {
        $think.remove();
        $("<span>").addClass("ln").text(line).appendTo($body);
        scrollToEnd();
        if (i === lines.length - 1) finish();
      }, wait);
      wait += PACE.gap[Math.min(i, PACE.gap.length - 1)];
    });
  }

  // 返信が届いたら、返信先のコメントの［返信する］を消す
  if (kind === "reply" && e.parent) {
    replied.add(e.parent);
    if (replyButtons[e.parent]) {
      replyButtons[e.parent].remove();
      delete replyButtons[e.parent];
    }
  }

  $row.append($bub);
  $("#output").append($row);

  scrollToEnd();
}

// 課題の最低限②：いちばん下（最新）までスクロールする
function scrollToEnd() {
  const out = $("#output")[0];
  out.scrollTop = out.scrollHeight;
}

// ---------- 返信を始める・やめる ----------
function startReply(key, turn, text, tab) {
  replyTarget = { key, turn, text, tab };
  drawBeing();
  const short = text.length > 24 ? text.slice(0, 24) + "…" : text;
  $("#replyText").text("返信先：toitoi「" + short + "」");
  $("#replyTo").addClass("show");
  $("#text").attr("placeholder", "返信を書く").trigger("focus");
}

function cancelReply() {
  replyTarget = null;
  drawBeing();
  $("#replyTo").removeClass("show");
  $("#text").attr("placeholder", pickExample(currentTab)); // 薄い字の例は、出すたびに替える
}

// ---------- 送る ----------
async function send() {
  if (sending) return;
  const name = $("#uname").val().trim() || "久末";
  const text = $("#text").val().trim();
  if (!text) return;                                    // 空は送らない
  if (text.length > MAX_LENGTH) {                       // 200字を超えたら送らない
    showNotice(MAX_LENGTH + "字までにしてください。");
    return;
  }

  sending = true;
  $("#send").prop("disabled", true);
  showNotice("");
  const target = replyTarget;                           // 送る前の返信先を覚えておく

  try {
    // ① 自分の書き込みを保存する
    const tab = target ? target.tab : currentTab;          // 返信は、返信先と同じメニューに入れる
    const mine = { name, text, time: nowText(), kind: target ? "reply" : "good", who: "me", tab };
    if (tab === "morning" && !target && picks.length) mine.picks = [...picks];
    if (target) mine.parent = target.key;
    const myKey = await addEntry(mine);
    waitingFor.add(myKey);                              // この書き込みへの返事は、間を置いて出す

    $("#text").val("");
    if (!target && tab === "morning") { picks = []; openShelf = null; generated = ""; }
    cancelReply();

    // ② 保存が済んだ後に、toitoi の返事を1回だけ作って保存する
    const turn = target ? target.turn + 1 : 1;
    await addEntry({
      name: "toitoi",
      text: botReply(text, turn, tab, target ? conversation(target.key) : []),
      tab,
      time: nowText(),
      kind: "comment",
      who: "toitoi",
      parent: myKey,
      turn,
    });
  } catch (err) {
    console.error(err);
    showNotice("保存できませんでした。書いた文は残しています。");
  } finally {
    sending = false;
    $("#send").prop("disabled", false);
  }
}

// ---------- ボタンとキーのつなぎ ----------
$("#send").on("click", send);

$("#text").on("keydown", function (e) {
  // Enter で送る。Shift＋Enter は改行。日本語の変換を確定する Enter では送らない
  if (e.key === "Enter" && !e.shiftKey && !e.originalEvent.isComposing) {
    e.preventDefault();
    send();
  }
});

$("#cancel").on("click", cancelReply);

// メニューを切り替える：そのメニューの書き込みだけを見せ、案内と薄い字を替える
function showTab(tab) {
  currentTab = tab;
  $("#text").toggleClass("morning", tab === "morning");
  $(".tabs button").removeClass("on");
  $('.tabs button[data-tab="' + tab + '"]').addClass("on");
  $("#guide").text(MENU[tab].guide);
  cancelReply();
  $("#output .row").each(function () {
    $(this).toggle($(this).attr("data-tab") === tab);
  });
  const out = $("#output")[0];
  out.scrollTop = out.scrollHeight;
}

$(".tabs button").on("click", function () {
  showTab($(this).data("tab"));
});
showTab("now");

// ---------- 始めに：保存先を表示し、届いた分を表示し続ける ----------
$("#mode").text(
  storeMode() === "firebase"
    ? "保存先：Firebase（練習用。仮の文だけを書く）"
    : "保存先：このブラウザの中（Firebase の設定がまだのため）"
);

watchEntries(render).catch((err) => {
  console.error(err);
  showNotice("データを読み込めませんでした。");
});
