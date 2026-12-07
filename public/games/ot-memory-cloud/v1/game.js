import { isFirebaseConfigured } from './firebase-config.js';

const $ = id => document.getElementById(id);
const difficulties = {
  '3x4': { columns: 4, pairs: 6 },
  '4x4': { columns: 4, pairs: 8 },
  '4x5': { columns: 5, pairs: 10 },
};
const symbols = ['🍎','🍋','🍇','🍓','🍉','🥕','🌼','🐳','🌈','⭐'];
const localStorageKey = 'ot-memory-demo-v1';
let selected = '3x4';
let cards = [], first = null, second = null, locked = false;
let flipped = 0, matched = 0, elapsed = 0, intervalId = null;
let finished = false, started = false, gameId = 0;
let firebase = null, currentUser = null;

function message(text) { $('authMessage').textContent = text; }
function markMode() {
  $('modeTag').textContent = currentUser ? '● Firebase 雲端紀錄模式' : '● 本機試玩模式（不跨裝置）';
  $('historyHint').textContent = currentUser
    ? '顯示此登入帳號最近 20 筆雲端紀錄。'
    : '只顯示此瀏覽器的本機試玩紀錄，不會跨裝置同步，也不會在登入後自動上傳。';
}
function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function fmtTime(seconds) {
  const mm = String(Math.floor(seconds / 60)).padStart(2,'0');
  const ss = String(seconds % 60).padStart(2,'0');
  return `${mm}:${ss}`;
}
function updateStats() {
  $('flips').textContent = String(flipped);
  $('matches').textContent = `${matched} / ${difficulties[selected].pairs}`;
  $('timer').textContent = fmtTime(elapsed);
}
function newGame() {
  gameId++;
  if (intervalId) clearInterval(intervalId);
  intervalId = null;
  selected = $('difficulty').value;
  const config = difficulties[selected];
  const pairSymbols = symbols.slice(0,config.pairs);
  cards = shuffle([...pairSymbols,...pairSymbols]).map((symbol,i) => ({ symbol, i, matched:false, revealed:false }));
  first = second = null; locked = false; flipped = matched = elapsed = 0;
  started = finished = false;
  $('result').classList.add('hidden');
  $('result').textContent = '';
  $('board').style.setProperty('--cols',String(config.columns));
  updateStats(); renderBoard();
}
function startTimer() {
  if (started) return;
  started = true;
  const currentGame = gameId;
  intervalId = setInterval(() => {
    if (currentGame !== gameId || finished) { clearInterval(intervalId); return; }
    elapsed++;
    updateStats();
  }, 1000);
}
function renderBoard() {
  const board = $('board');
  board.replaceChildren();
  cards.forEach(card => {
    const tile = document.createElement('button');
    const visible = card.revealed || card.matched;
    tile.type = 'button';
    tile.className = `card-tile${visible ? ' turned' : ''}${card.matched ? ' matched' : ''}`;
    tile.textContent = visible ? card.symbol : '?';
    tile.setAttribute('aria-label', `第 ${card.i+1} 張，${visible ? card.symbol : '未翻開'}`);
    tile.disabled = Boolean(card.matched || finished);
    tile.addEventListener('click',() => flipCard(card.i));
    board.append(tile);
  });
}
function flipCard(index) {
  const card = cards[index];
  if (!card || locked || finished || card.matched || card.revealed) return;
  startTimer();
  card.revealed = true;
  flipped++;
  if (first === null) { first = index; updateStats(); renderBoard(); return; }
  second = index;
  locked = true;
  updateStats(); renderBoard();
  if (cards[first].symbol === cards[second].symbol) {
    cards[first].matched = cards[second].matched = true;
    matched++;
    first = second = null; locked = false;
    updateStats(); renderBoard();
    if (matched === difficulties[selected].pairs) void finishGame();
    return;
  }
  const thisGame = gameId;
  const a = first, b = second;
  setTimeout(() => {
    if (thisGame !== gameId) return;
    cards[a].revealed = false;
    cards[b].revealed = false;
    first = second = null; locked = false;
    renderBoard();
  },800);
}
function getLocalRecords() {
  try {
    const value = JSON.parse(localStorage.getItem(localStorageKey) || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
function saveLocalRecord(record) {
  try {
    localStorage.setItem(localStorageKey, JSON.stringify([record,...getLocalRecords()].slice(0,20)));
    return true;
  } catch { return false; }
}
function scoreGame() {
  const pairs = difficulties[selected].pairs;
  return Math.max(0,Math.min(100,Math.round(100 - (flipped - pairs*2)*2 - elapsed * 0.15)));
}
async function finishGame() {
  finished = true;
  if (intervalId) clearInterval(intervalId);
  intervalId = null;
  const record = {
    difficulty:selected, pairs:difficulties[selected].pairs,
    flips:flipped, durationSec:elapsed, score:scoreGame(), time:Date.now(),
  };
  const result = $('result');
  result.classList.remove('hidden');
  result.textContent = `完成！得分 ${record.score} 分，翻牌 ${record.flips} 次，用時 ${fmtTime(record.durationSec)}。正在儲存…`;
  const userAtFinish = currentUser;
  if (userAtFinish && firebase) {
    try {
      await firebase.saveCloudRecord(userAtFinish.uid,record);
      result.textContent = `完成！得分 ${record.score} 分。✅ 已儲存至雲端帳號。`;
      // 登出或切換帳號可能在儲存過程中發生；不刷新另一帳號的歷史紀錄。
      if (currentUser?.uid === userAtFinish.uid) await loadHistory();
    } catch (err) {
      result.textContent = `完成！得分 ${record.score} 分。但雲端儲存失敗，請檢查連線與安全規則，並重新試玩。錯誤：${friendlyError(err)}`;
    }
  } else {
    const ok = saveLocalRecord(record);
    result.textContent = `完成！得分 ${record.score} 分。${ok ? '✅ 已存在本機瀏覽器（尚未同步雲端）。' : '⚠️ 本機無法保存，請檢查瀏覽器儲存權限。'}`;
    await loadHistory();
  }
}
function friendlyError(err) {
  const map = {
    'auth/invalid-email':'電子郵件格式不正確',
    'auth/email-already-in-use':'此電子郵件已註冊',
    'auth/invalid-credential':'帳號或密碼不正確',
    'auth/weak-password':'密碼強度不足，請使用至少 6 個字元',
    'auth/operation-not-allowed':'請至 Firebase Authentication 開啟電子郵件／密碼登入',
    'auth/network-request-failed':'網路連線失敗',
    'permission-denied':'資料庫權限被拒絕，請確認 Firestore 規則已發佈',
  };
  return map[err?.code] || (err?.message || '未知錯誤');
}
function renderHistory(rows) {
  const body = $('historyBody');
  body.replaceChildren();
  if (!rows.length) {
    const tr=document.createElement('tr');const td=document.createElement('td');
    td.colSpan=5;td.className='empty';td.textContent='目前沒有紀錄，完成一局後就會顯示。';tr.append(td);body.append(tr);return;
  }
  for (const r of rows) {
    const tr=document.createElement('tr');
    const date = typeof r.time === 'number' ? new Date(r.time).toLocaleString('zh-TW',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}) : '同步中';
    [date,r.difficulty,String(r.flips),fmtTime(r.durationSec),String(r.score)].forEach(value => {
      const td=document.createElement('td');td.textContent=value;tr.append(td);
    });
    body.append(tr);
  }
}
async function loadHistory() {
  const requestUser = currentUser?.uid || null;
  if (!requestUser || !firebase) { renderHistory(getLocalRecords()); return; }
  try {
    const rows = await firebase.fetchCloudRecords(requestUser);
    if (currentUser?.uid === requestUser) renderHistory(rows);
  } catch (err) {
    if (currentUser?.uid === requestUser) {
      renderHistory([]);
      $('historyHint').textContent=`讀取雲端紀錄失敗：${friendlyError(err)}`;
    }
  }
}
async function initializeFirebase() {
  if (!isFirebaseConfigured) {
    markMode();await loadHistory();return;
  }
  $('authPanel').classList.remove('hidden');
  $('accountHint').textContent='已填入 Firebase 設定。建立測試帳號或登入後，遊戲完成會儲存到雲端。';
  try {
    firebase = await import('./firebase-service.js');
    firebase.listenForAuth(async user => {
      currentUser=user;
      $('authForm').classList.toggle('hidden',Boolean(user));
      $('signedIn').classList.toggle('hidden',!user);
      $('accountEmail').textContent=user?.email || '';
      message(user ? '登入成功，這次完成的遊戲會保存在雲端。' : '尚未登入；試玩紀錄只存在這個瀏覽器。');
      markMode();await loadHistory();
    });
  } catch(err) {
    $('authPanel').classList.add('hidden');
    $('accountHint').textContent='Firebase 載入失敗，目前仍可在本機模式試玩。請檢查設定與網路。';
    message(friendlyError(err));
    await loadHistory();
  }
}
async function authAction(kind) {
  if (!firebase) return;
  const email=$('email').value.trim();
  const password=$('password').value;
  if (!email || password.length < 6) { message('請填入電子郵件及至少 6 字元的密碼。'); return; }
  $('loginBtn').disabled=$('registerBtn').disabled=true;
  message('正在處理帳號…');
  try {
    if (kind === 'register') await firebase.register(email,password);
    else await firebase.login(email,password);
    $('password').value='';
  } catch(err) { message(friendlyError(err)); }
  finally {$('loginBtn').disabled=$('registerBtn').disabled=false;}
}
$('difficulty').addEventListener('change',newGame);
$('resetBtn').addEventListener('click',newGame);
$('refreshBtn').addEventListener('click',()=>{void loadHistory();});
$('authForm').addEventListener('submit',event=>{event.preventDefault();void authAction('login');});
$('registerBtn').addEventListener('click',()=>{void authAction('register');});
$('logoutBtn').addEventListener('click',async()=>{if(firebase){try{await firebase.logout();}catch(err){message(friendlyError(err));}}});
newGame();
void initializeFirebase();
