/* Firebase optional extension. The original games remain usable without configuration or internet. */
const el = id => document.getElementById(id);
const status = (message, tone = 'default') => {
  el('cloudStatus').textContent = message;
  el('cloudStatus').dataset.tone = tone;
};
const recordsStatus = (message, tone = 'default') => {
  el('cloudRecordsMessage').textContent = message;
  el('cloudRecordsMessage').dataset.tone = tone;
};
const toggle = (id, show) => el(id).classList.toggle('hidden', !show);
const config = window.OT_FIREBASE_CONFIG;
const ready = config && typeof config === 'object' &&
  ['apiKey', 'authDomain', 'projectId', 'appId'].every(k => typeof config[k] === 'string' && config[k].trim() !== '' && !config[k].includes('...'));

if (!ready) {
  el('cloudBadge').textContent = '離線模式';
  status('遊戲已可照常使用。要啟用雲端登入，請先在 firebase-config.js 貼入 Firebase 的 Config。');
  recordsStatus('尚未連接 Firebase。原本三種團體遊戲都可以使用；設定完成後才會出現登入及雲端紀錄。');
} else {
  initCloud().catch(err => {
    console.error('Firebase initialization failed', err);
    el('cloudBadge').textContent = '連線失敗';
    status('Firebase 無法初始化，請確認設定、網路及瀏覽器主控台錯誤。遊戲仍可使用。', 'error');
  });
}

async function initCloud() {
  // A pinned Web SDK version, loaded only when Firebase has been configured.
  const VERSION = '11.10.0';
  const [{ initializeApp }, authSDK, dbSDK] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${VERSION}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${VERSION}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${VERSION}/firebase-firestore.js`)
  ]);
  const { getAuth, onAuthStateChanged, signInWithEmailAndPassword,
    createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } = authSDK;
  const { getFirestore, collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp } = dbSDK;
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  let currentUser = null;
  let busy = false;
  const emailField = el('cloudEmail');
  const passwordField = el('cloudPassword');
  const submit = el('cloudLogin');
  const signup = el('cloudSignup');
  const reset = el('cloudReset');
  const reload = el('cloudRefresh');

  const errorMessage = error => {
    const messages = {
      'auth/invalid-email': '電子郵件格式不正確。',
      'auth/invalid-credential': '帳號或密碼不正確，請再確認。',
      'auth/email-already-in-use': '這個 Email 已經有帳號，請改用登入。',
      'auth/weak-password': '密碼強度不足，請設定更長的密碼。',
      'auth/too-many-requests': '嘗試次數過多，請稍後再試。',
      'auth/operation-not-allowed': '目前專案尚未允許電子郵件／密碼登入或註冊。',
      'auth/network-request-failed': '網路連線異常，請檢查網路。',
      'permission-denied': '沒有存取權限。請依使用說明發布正確的 Firestore 安全規則。',
      'unavailable': '資料庫目前無法連線，請稍後再試。'
    };
    return messages[error?.code] || `操作失敗（${error?.code || '未知錯誤'}）。請檢查 Firebase 設定。`;
  };
  const userCollection = uid => collection(db, 'users', uid, 'memory_records');
  function setBusy(value) {
    busy = value;
    [submit, signup, reset].forEach(btn => { btn.disabled = value; });
    reload.disabled = value || !currentUser;
  }
  function clearRecords() { el('cloudRecordsList').replaceChildren(); }

  async function loadRecords() {
    if (!currentUser) return;
    const uid = currentUser.uid;
    setBusy(true);
    recordsStatus('正在讀取雲端紀錄……');
    try {
      const snapshot = await getDocs(query(userCollection(uid), orderBy('completedAt', 'desc'), limit(30)));
      // Prevent records from the previous account appearing if the user changes while loading.
      if (!currentUser || currentUser.uid !== uid) return;
      clearRecords();
      if (snapshot.empty) {
        recordsStatus('目前還沒有紀錄。完成一局記憶翻牌，系統就會自動儲存這次團體活動結果。');
        return;
      }
      recordsStatus(`最近 ${snapshot.size} 筆記憶翻牌團體紀錄（最多顯示 30 筆，不含病友個資）。`);
      for (const doc of snapshot.docs) {
        const record = doc.data();
        const date = record.completedAt?.toDate?.();
        const dateText = date ? new Intl.DateTimeFormat('zh-TW', { dateStyle: 'medium', timeStyle: 'short' }).format(date) : '剛剛完成';
        const row = document.createElement('article');
        row.className = 'record-row';
        const cells = [
          ['完成日期', dateText],
          ['翻牌盤面', `${record.rows} × ${record.cols}｜${record.mode === 'visible' ? '看圖配對' : '蓋牌記憶'}`],
          ['嘗試次數', `${record.attempts} 次｜${record.pairs} 對`],
          ['經過時間', `${record.durationSeconds} 秒`]
        ];
        for (const [label, value] of cells) {
          const cell = document.createElement('div');
          const small = document.createElement('small');
          const strong = document.createElement('strong');
          small.textContent = label;
          strong.textContent = value;
          cell.append(small, strong);
          row.append(cell);
        }
        el('cloudRecordsList').append(row);
      }
    } catch (err) {
      console.error('Read history failed', err);
      recordsStatus(`讀取失敗：${errorMessage(err)}`, 'error');
    } finally {
      setBusy(false);
    }
  }

  el('cloudBadge').textContent = '已連接';
  toggle('cloudAuthForm', true);
  status('Firebase 已準備就緒，請用治療師測試帳號登入。');
  onAuthStateChanged(auth, user => {
    currentUser = user;
    toggle('cloudAuthForm', !user);
    toggle('cloudSignedIn', !!user);
    el('cloudBadge').textContent = user ? '已登入' : '尚未登入';
    if (user) {
      el('cloudUserEmail').textContent = user.email || '已登入帳號';
      passwordField.value = '';
      status('已登入。完成記憶翻牌後將自動儲存團體紀錄。', 'good');
      reload.disabled = false;
      loadRecords();
    } else {
      reload.disabled = true;
      clearRecords();
      status('請登入或建立測試帳號，登入後的記憶翻牌成果才會儲存雲端。');
      recordsStatus('尚未登入；為保護資料，歷史紀錄不會公開顯示。');
    }
  }, err => status(`登入狀態無法確認：${errorMessage(err)}`, 'error'));

  el('cloudAuthForm').addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, emailField.value.trim(), passwordField.value);
    } catch (err) {
      status(`登入失敗：${errorMessage(err)}`, 'error');
    } finally {
      setBusy(false);
    }
  });
  signup.addEventListener('click', async () => {
    if (busy) return;
    if (!emailField.reportValidity() || !passwordField.reportValidity()) return;
    setBusy(true);
    try {
      await createUserWithEmailAndPassword(auth, emailField.value.trim(), passwordField.value);
    } catch (err) {
      status(`註冊失敗：${errorMessage(err)}`, 'error');
    } finally {
      setBusy(false);
    }
  });
  reset.addEventListener('click', async () => {
    if (busy) return;
    if (!emailField.reportValidity()) return;
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, emailField.value.trim());
      status('如果此信箱已註冊，請查看信箱中的密碼重設郵件。', 'good');
    } catch (err) {
      status(`寄送失敗：${errorMessage(err)}`, 'error');
    } finally {
      setBusy(false);
    }
  });
  el('cloudLogout').addEventListener('click', async () => {
    try { await signOut(auth); } catch (err) { status(`登出失敗：${errorMessage(err)}`, 'error'); }
  });
  reload.addEventListener('click', loadRecords);

  window.addEventListener('ot:memory-complete', async event => {
    if (!currentUser) {
      status('記憶翻牌已完成，但尚未登入，這次成果沒有上傳雲端。', 'error');
      return;
    }
    const r = event.detail;
    if (!r || r.game !== 'memory') return;
    const uid = currentUser.uid;
    const record = {
      game: 'memory',
      rows: Number(r.rows), cols: Number(r.cols), pairs: Number(r.pairs),
      attempts: Number(r.attempts), durationSeconds: Number(r.durationSeconds),
      mode: r.mode, theme: r.theme, previewSeconds: Number(r.previewSeconds),
      teamMode: r.teamMode, completedAt: serverTimestamp()
    };
    status('正在儲存這次記憶翻牌紀錄……');
    try {
      await addDoc(userCollection(uid), record);
      if (currentUser?.uid === uid) {
        status('✅ 記憶翻牌紀錄已成功儲存到 Firebase。', 'good');
        await loadRecords();
      }
    } catch (err) {
      console.error('Save history failed', err);
      status(`雲端儲存失敗：${errorMessage(err)}。本次未確認成功，請檢查資料庫規則。`, 'error');
    }
  });
}
