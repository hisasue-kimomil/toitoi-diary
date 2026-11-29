// 画面の動きを受け持つファイル
// 「押したら送る」「届いたら吹き出しを足す」「返信する」をここで行う。
// 保存は store.js、toitoi の返事の文は bot.js に任せる。

import { addEntry, watchEntries, storeMode } from "./store.js";
import { botReply, MAX_TURN } from "./bot.js";

const MAX_LENGTH = 200;
const KINDS = ["good", "comment", "reply"]; // 決めた種類（これ以外は「良かったこと」として扱う）

let replyTarget = null; // 返信先のコメント { key, turn, text }。返信中でなければ null
let sending = false;    // 送っている途中か（二重に送らないため）
const replyButtons = {}; // コメントの番号 → そのコメントの［返信する］ボタン
const replied = new Set(); // もう返信が付いたコメントの番号（1つのコメントに返信は1回まで）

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
  const isBot = e.who === "toitoi";                       // 決めた値のときだけ toitoi として扱う
  const kind = KINDS.includes(e.kind) ? e.kind : "good";
  const turn = Number(e.turn) || 0;

  const $row = $("<div>").addClass("row");
  if (!isBot) $row.addClass("me");

  if (isBot) {
    const face = turn >= MAX_TURN ? "img/face_arigato.webp" : "img/face_unazuku.webp";
    $("<img>").addClass("av").attr({ src: face, alt: "toitoi" }).appendTo($row);
  }

  const $bub = $("<div>").addClass("bub");
  if (kind === "reply") $bub.addClass("reply");

  // 文字は全部 .text() で入れる（書かれた <b> や <script> を、文字のまま見せるため）
  $("<div>").addClass("body").text(e.text).appendTo($bub);
  $("<span>").addClass("meta").text(String(e.name || "") + "　" + String(e.time || "")).appendTo($bub);

  // toitoi のコメントで、まだ閉じていないものにだけ［返信する］を付ける
  // （返信が付いたコメントには出さない。話が枝分かれしないように）
  if (isBot && kind === "comment" && turn < MAX_TURN && !replied.has(key)) {
    replyButtons[key] = $("<button>")
      .attr("type", "button")
      .addClass("rp")
      .text("返信する")
      .on("click", () => startReply(key, turn, e.text))
      .appendTo($bub);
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

  // 課題の最低限②：いちばん下（最新）までスクロールする
  const out = $("#output")[0];
  out.scrollTop = out.scrollHeight;
}

// ---------- 返信を始める・やめる ----------
function startReply(key, turn, text) {
  replyTarget = { key, turn, text };
  const short = text.length > 24 ? text.slice(0, 24) + "…" : text;
  $("#replyText").text("返信先：toitoi「" + short + "」");
  $("#replyTo").addClass("show");
  $("#text").attr("placeholder", "返信を書く").trigger("focus");
}

function cancelReply() {
  replyTarget = null;
  $("#replyTo").removeClass("show");
  $("#text").attr("placeholder", "良かったことを書く（1〜3つ）");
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
    const mine = { name, text, time: nowText(), kind: target ? "reply" : "good", who: "me" };
    if (target) mine.parent = target.key;
    const myKey = await addEntry(mine);

    $("#text").val("");
    cancelReply();

    // ② 保存が済んだ後に、toitoi の返事を1回だけ作って保存する
    const turn = target ? target.turn + 1 : 1;
    await addEntry({
      name: "toitoi",
      text: botReply(text, turn),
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

// タブ：朝・夜は準備中（作業11で作る）
$(".tabs button").on("click", function () {
  $(".tabs button").removeClass("on");
  $(this).addClass("on");
  const tab = $(this).data("tab");
  $("#soon").text(tab === "good" ? "" : "朝・夜は準備中です（時間が残れば作ります）。");
});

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
