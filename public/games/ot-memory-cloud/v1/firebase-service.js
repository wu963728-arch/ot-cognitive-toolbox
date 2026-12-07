// 純網頁版本：使用 Firebase CDN 的 ESM 匯入，無須安裝 npm 或建置。
// 日後進階到正式產品，建議改為使用 npm 與 bundler 管理版本。
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.1.0/firebase-app.js';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut,
} from 'https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js';
import {
  getFirestore, collection, addDoc, getDocs,
  query, orderBy, limit, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/13.1.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export function listenForAuth(callback) { return onAuthStateChanged(auth, callback); }
export function register(email, password) { return createUserWithEmailAndPassword(auth, email, password); }
export function login(email, password) { return signInWithEmailAndPassword(auth, email, password); }
export function logout() { return signOut(auth); }

export async function saveCloudRecord(uid, record) {
  // UID 從 Firebase Auth 的目前登入使用者取得，不從一般輸入欄位取值。
  if (!auth.currentUser || auth.currentUser.uid !== uid) throw new Error('尚未登入或登入狀態已變更');
  await addDoc(collection(db, 'users', uid, 'sessions'), {
    gameId: 'memory',
    difficulty: record.difficulty,
    pairs: record.pairs,
    flips: record.flips,
    durationSec: record.durationSec,
    score: record.score,
    createdAt: serverTimestamp(),
  });
}

export async function fetchCloudRecords(uid) {
  if (!auth.currentUser || auth.currentUser.uid !== uid) throw new Error('尚未登入或登入狀態已變更');
  const ref = collection(db, 'users', uid, 'sessions');
  const snap = await getDocs(query(ref, orderBy('createdAt', 'desc'), limit(20)));
  return snap.docs.map(row => {
    const data = row.data();
    return {
      id: row.id,
      difficulty: data.difficulty,
      flips: data.flips,
      durationSec: data.durationSec,
      score: data.score,
      time: data.createdAt?.toDate?.()?.getTime?.() ?? null,
    };
  });
}
