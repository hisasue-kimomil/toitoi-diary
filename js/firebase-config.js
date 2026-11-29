// Firebase の設定
// Firebase の画面（プロジェクトの設定 → 全般 → マイアプリ「chat」→ SDK の設定と構成 → Config）からコピーしたもの。
// null にすると、このブラウザの中（localStorage）に保存して動く（Firebase なしで試せる）。
// 注意：課題の Firebase はテストモード（2026/12/25 まで誰でも読み書きできる）。
//       この設定は公開するページに載るので、中に入れるのは「（仮）」の文だけにする。

export const firebaseConfig = {
  apiKey: "AIzaSyDDtjzN9wqW6N8tPunegY0AnapG86f7AI8",
  authDomain: "gs-app-6a3de.firebaseapp.com",
  databaseURL: "https://gs-app-6a3de-default-rtdb.firebaseio.com",
  projectId: "gs-app-6a3de",
  storageBucket: "gs-app-6a3de.firebasestorage.app",
  messagingSenderId: "1020564105610",
  appId: "1:1020564105610:web:4f1f1470d6ac6ee2d38073",
};
