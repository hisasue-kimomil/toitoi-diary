// データの出し入れだけを受け持つファイル（保存先の差し替え口）
// 画面のファイル（main.js）は、ここの addEntry と watchEntries しか使わない。
// だから保存先を Firebase から別のものに替えるときは、このファイルだけを書き換えればよい。

import { firebaseConfig } from "./firebase-config.js";

const PATH = "toitoi/diary";                 // Firebase の中の置き場所
const LOCAL_KEY = "toitoi-diary-poc";        // Firebase なしで動くときの、ブラウザの中の置き場所
const SDK = "https://www.gstatic.com/firebasejs/9.1.0/";

const mode = firebaseConfig ? "firebase" : "local";

// いまの保存先を返す（画面の下に表示するため）
export function storeMode() {
  return mode;
}

// ---------- Firebase を使うとき ----------
let fb = null;

async function connectFirebase() {
  if (fb) return fb;
  const appSdk = await import(SDK + "firebase-app.js");
  const dbSdk = await import(SDK + "firebase-database.js");
  const app = appSdk.initializeApp(firebaseConfig);
  const db = dbSdk.getDatabase(app);
  fb = { dbSdk, listRef: dbSdk.ref(db, PATH) };
  return fb;
}

// ---------- ブラウザの中（localStorage）を使うとき ----------
const listeners = [];
const seen = new Set();

function loadLocal() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function saveLocal(list) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
}

function tellListeners(item) {
  if (seen.has(item.key)) return;
  seen.add(item.key);
  listeners.forEach((cb) => cb(item.key, item.entry));
}

// 別のタブで書かれた分も届くようにする（Firebase のリアルタイムに近い動き）
window.addEventListener("storage", (e) => {
  if (e.key !== LOCAL_KEY) return;
  loadLocal().forEach(tellListeners);
});

// ---------- 画面から使う2つの関数 ----------

// 1件保存して、その番号（key）を返す
export async function addEntry(entry) {
  if (mode === "firebase") {
    const { dbSdk, listRef } = await connectFirebase();
    const newRef = dbSdk.push(listRef);   // 番号（key）を作る
    await dbSdk.set(newRef, entry);       // その番号の所に中身を保存する
    return newRef.key;
  }
  const key = "L" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const list = loadLocal();
  list.push({ key, entry });
  saveLocal(list);
  tellListeners({ key, entry });
  return key;
}

// 1件増えるたびに cb(key, entry) を呼ぶ。始めに、今ある分も1件ずつ呼ぶ
export async function watchEntries(cb) {
  if (mode === "firebase") {
    const { dbSdk, listRef } = await connectFirebase();
    dbSdk.onChildAdded(listRef, (snap) => cb(snap.key, snap.val()));
    return;
  }
  listeners.push(cb);
  loadLocal().forEach(tellListeners);
}
