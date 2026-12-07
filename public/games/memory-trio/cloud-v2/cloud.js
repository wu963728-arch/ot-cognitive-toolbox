/* Firebase extension: three games, anonymous group results, backwards-compatible history. */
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
  status('遊戲仍可正常使用。若要登入及保存紀錄，請先把已設定的 firebase-config.js 放入這個資料夾。');
  recordsStatus('尚未連接 Firebase。三種遊戲都可以離線操作，但不會新增雲端紀錄。');
} else {
  initCloud().catch(err => {
    console.error('Firebase initialization failed', err);
    el('cloudBadge').textContent = '連線失敗';
    status('Firebase 無法初始化，請檢查 Firebase 設定和網路；遊戲仍可使用。', 'error');
  });
}

async function initCloud() {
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
  let historyRequest = 0;
  const emailField = el('cloudEmail');
  const passwordField = el('cloudPassword');
  const submit = el('cloudLogin');
  const signup = el('cloudSignup');
  const reset = el('cloudReset');
  const reload = el('cloudRefresh');

  const errorMessage = error => {
    const messages = {
      'auth/invalid-email': '電子郵件格式不正確。',
      'auth/invalid-credential': '帳號或密碼不正確。',
      'auth/email-already-in-use': '此 Email 已註冊，請改用登入。',
      'auth/weak-password': '密碼強度不足，請設定更長的密碼。',
      'auth/too-many-requests': '嘗試次數過多，請稍後再試。',
      'auth/operation-not-allowed': '尚未開啟 Email/Password 登入方式。',
      'auth/network-request-failed': '網路連線異常。',
      'permission-denied': '存取被拒絕。請確認新版 firestore.rules 已在 Firebase 發布。',
      'failed-precondition': '資料庫查詢條件不符合設定，請確認 Firestore 索引與規則。',
      'unavailable': '資料庫暫時無法連線。'
    };
    return messages[error?.code] || `操作失敗（${error?.code || '未知錯誤'}），請查看瀏覽器主控台。`;
  };
  const newRecords = uid => collection(db, 'users', uid, 'game_records');
  const oldRecords = uid => collection(db, 'users', uid, 'memory_records');
  function setBusy(value) {
    busy = value;
    [submit, signup, reset].forEach(btn => { btn.disabled = value; });
    reload.disabled = value || !currentUser;
  }
  function clearRecords() { el('cloudRecordsList').replaceChildren(); }

  const labels = { spot:'找共同圖案', memory:'記憶翻翻牌', block:'堆疊積木記憶' };
  function recordCells(r, dateText) {
    const common = [['完成日期', dateText]];
    if (r.game === 'spot') return [...common,
      ['遊戲／難度', `🔎 找共同圖案｜每卡 ${r.symbolsPerCard ?? '—'} 圖`],
      ['完成題數', `${r.rounds ?? '—'} 題｜作答 ${r.attempts ?? '—'} 次`],
      ['提示／時間', `${r.hints ?? '—'} 次｜${r.durationSeconds ?? '—'} 秒`]
    ];
    if (r.game === 'block') return [...common,
      ['遊戲／難度', `🧱 積木記憶｜${r.columns ?? '—'} 柱`],
      ['完成題數', `${r.rounds ?? '—'} 題｜作答 ${r.attempts ?? '—'} 次`],
      ['模式／時間', `${r.mode === 'compare' ? '同時對照' : '先記再找'}｜${r.durationSeconds ?? '—'} 秒`]
    ];
    return [...common,
      ['遊戲／盤面', `🃏 記憶翻牌｜${r.rows ?? '—'} × ${r.cols ?? '—'}`],
      ['嘗試次數', `${r.attempts ?? '—'} 次｜${r.pairs ?? '—'} 對`],
      ['模式／時間', `${r.mode === 'visible' ? '看圖配對' : '蓋牌記憶'}｜${r.durationSeconds ?? '—'} 秒`]
    ];
  }

  async function loadRecords() {
    const user = currentUser;
    if (!user) return;
    const uid = user.uid, requestId = ++historyRequest;
    reload.disabled = true;
    recordsStatus('正在讀取三款遊戲的雲端紀錄……');
    try {
      // Keep older memory_records, while new game_records contains all three games.
      const [newSnapshot, legacySnapshot] = await Promise.all([
        getDocs(query(newRecords(uid), orderBy('completedAt', 'desc'), limit(30))),
        getDocs(query(oldRecords(uid), orderBy('completedAt', 'desc'), limit(30)))
      ]);
      if (!currentUser || currentUser.uid !== uid || requestId !== historyRequest) return;
      const all = [
        ...newSnapshot.docs.map(d => ({ ...d.data(), _id: `new:${d.id}` })),
        ...legacySnapshot.docs.map(d => ({ ...d.data(), _id: `old:${d.id}` }))
      ].sort((a,b) => (b.completedAt?.toMillis?.() || 0)-(a.completedAt?.toMillis?.() || 0)).slice(0,30);
      clearRecords();
      if (!all.length) {
        recordsStatus('目前沒有雲端紀錄。登入後完整完成任意一款遊戲，即會自動儲存匿名團體結果。');
        return;
      }
      recordsStatus(`最近 ${all.length} 筆團體活動紀錄（最多 30 筆，含舊版記憶翻牌紀錄；不含病友姓名）。`);
      for (const r of all) {
        const date = r.completedAt?.toDate?.();
        const dateText = date ? new Intl.DateTimeFormat('zh-TW',{dateStyle:'medium',timeStyle:'short'}).format(date) : '剛剛完成';
        const row = document.createElement('article');
        row.className = 'record-row';
        row.setAttribute('aria-label', `${labels[r.game] || '遊戲'}紀錄`);
        for (const [label, value] of recordCells(r,dateText)) {
          const cell = document.createElement('div');
          const small = document.createElement('small');
          const strong = document.createElement('strong');
          small.textContent = label;
          strong.textContent = value;
          cell.append(small,strong);
          row.append(cell);
        }
        el('cloudRecordsList').append(row);
      }
    } catch (err) {
      if (currentUser?.uid === uid && requestId === historyRequest) {
        console.error('Read history failed', err);
        recordsStatus(`讀取紀錄失敗：${errorMessage(err)}`, 'error');
      }
    } finally {
      if (currentUser?.uid === uid && requestId === historyRequest) reload.disabled = false;
    }
  }

  el('cloudBadge').textContent = '已連接';
  toggle('cloudAuthForm', true);
  status('Firebase 已準備就緒，請登入治療師測試帳號。');
  onAuthStateChanged(auth, user => {
    historyRequest++;
    currentUser = user;
    toggle('cloudAuthForm', !user);
    toggle('cloudSignedIn', !!user);
    el('cloudBadge').textContent = user ? '已登入' : '尚未登入';
    if (user) {
      el('cloudUserEmail').textContent = user.email || '已登入帳號';
      passwordField.value = '';
      status('已登入。三款遊戲完整完成一輪後，都會自動儲存匿名團體紀錄。','good');
      reload.disabled = false;
      loadRecords();
    } else {
      reload.disabled = true;
      clearRecords();
      status('請登入或建立測試帳號，才能自動儲存三款遊戲的團體紀錄。');
      recordsStatus('尚未登入。歷史紀錄不會公開顯示。');
    }
  }, err => status(`登入狀態無法確認：${errorMessage(err)}`, 'error'));

  el('cloudAuthForm').addEventListener('submit', async event => {
    event.preventDefault(); if (busy) return; setBusy(true);
    try { await signInWithEmailAndPassword(auth,emailField.value.trim(),passwordField.value); }
    catch (err) { status(`登入失敗：${errorMessage(err)}`, 'error'); }
    finally { setBusy(false); }
  });
  signup.addEventListener('click', async () => {
    if (busy || !emailField.reportValidity() || !passwordField.reportValidity()) return;
    setBusy(true);
    try { await createUserWithEmailAndPassword(auth,emailField.value.trim(),passwordField.value); }
    catch (err) { status(`註冊失敗：${errorMessage(err)}`, 'error'); }
    finally { setBusy(false); }
  });
  reset.addEventListener('click', async () => {
    if (busy || !emailField.reportValidity()) return;
    setBusy(true);
    try { await sendPasswordResetEmail(auth,emailField.value.trim()); status('如信箱已註冊，請查看密碼重設郵件。','good'); }
    catch (err) { status(`寄送失敗：${errorMessage(err)}`, 'error'); }
    finally { setBusy(false); }
  });
  el('cloudLogout').addEventListener('click', async () => {
    try { await signOut(auth); } catch (err) { status(`登出失敗：${errorMessage(err)}`,'error'); }
  });
  reload.addEventListener('click', loadRecords);

  window.addEventListener('ot:game-complete', async event => {
    const result = event.detail;
    if (!result || !['memory','spot','block'].includes(result.game)) return;
    const user = currentUser;
    if (!user) {
      status(`${labels[result.game]}已完成，但未登入，因此沒有上傳雲端。`, 'error');
      return;
    }
    const uid = user.uid;
    // Only the expected public aggregate fields are sent; never send patient data.
    const base = { game:result.game, teamMode:result.teamMode,
      durationSeconds:result.durationSeconds, completedAt:serverTimestamp() };
    const payload = result.game === 'memory' ? {
      rows:result.rows,cols:result.cols,pairs:result.pairs,attempts:result.attempts,
      mode:result.mode,theme:result.theme,previewSeconds:result.previewSeconds
    } : result.game === 'spot' ? {
      symbolsPerCard:result.symbolsPerCard,rounds:result.rounds,attempts:result.attempts,hints:result.hints
    } : {
      columns:result.columns,rounds:result.rounds,attempts:result.attempts,hints:result.hints,
      mode:result.mode,observeSeconds:result.observeSeconds
    };
    status(`正在儲存「${labels[result.game]}」的雲端紀錄……`);
    try {
      await addDoc(newRecords(uid),{...base,...payload});
      if (currentUser?.uid === uid) {
        status(`✅ ${labels[result.game]}紀錄已成功儲存到 Firebase。`,'good');
        await loadRecords();
      }
    } catch (err) {
      console.error('Save history failed',err);
      if (currentUser?.uid === uid) status(`雲端儲存失敗：${errorMessage(err)}。本次尚未確認儲存成功。`,'error');
    }
  });
}
