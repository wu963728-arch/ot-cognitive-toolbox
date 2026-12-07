/* 格子大挑戰 | 單機版，無網路請求、無第三方程式庫 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const palette = [
    { id: 1, name: '珊瑚紅', hex: '#ef8e80', mark: '●' },
    { id: 2, name: '海洋藍', hex: '#83b6d3', mark: '◆' },
    { id: 3, name: '向日黃', hex: '#f5cf73', mark: '★' },
    { id: 4, name: '薄荷綠', hex: '#8bc6a0', mark: '▲' },
    { id: 5, name: '薰衣紫', hex: '#baa6d7', mark: '■' },
    { id: 6, name: '橘子橙', hex: '#ecae78', mark: '✚' }
  ];
  const charToId = { R: 1, B: 2, Y: 3, G: 4, P: 5, O: 6, '.': 0 };
  const images = {
    heart: { name: '愛心', data: ['..RR.RR..','.RRRRRRR.','RRRRRRRRR','RRPRRRPRR','.RRRRRRR.','..RRRRR..','...RRR...','....R....','.........'] },
    flower: { name: '花朵', data: ['...P.P...','..PPPPP..','.PPPYP PP.'.replace(/ /g,''),'..PYYY P..'.replace(/ /g,''),'...YYY...','....G....','...GGG...','..G.G.G..','....G....'] },
    butterfly: { name: '蝴蝶', data: ['RR.....BB','RRR...BBB','RPRR.RBPB','RPRRGRBPB','.RRRGRBB.','..R.G.B..','..RRGRB..','...RGR...','....G....'] },
    house: { name: '小房子', data: ['....R....','...RRR...','..RRRRR..','.RRRRRRR.','BBBBBBBBB','BGGGBGGGB','BGGGBGGGB','BGGGYGGGB','BBBBBBBBB'] },
    rocket: { name: '火箭', data: ['....R....','...RRR...','...BBB...','...BYB...','...BBB...','..RBBBR..','..RBBBR..','...O.O...','..O...O..'] },
    apple: { name: '蘋果', data: ['....G....','...GGG...','..RRRRR..','.RRRRRRR.','.RRRPRRR.','.RRRRRRR.','..RRRRR..','...RRR...','.........'] }
  };
  for (const [name, picture] of Object.entries(images)) {
    if (picture.data.length !== 9 || picture.data.some(row => row.length !== 9)) {
      throw new Error('示範圖案資料錯誤：' + name);
    }
  }
  const levelTips = {
    2: ['入門 · 4 格', '練習單一步驟的辨色、配對與操作理解；可先示範一格。'],
    3: ['初階 · 9 格', '練習簡單位置對應，先從角落或中央找起。'],
    4: ['基礎 · 16 格', '練習有順序的視覺掃描；可先做一列，再做下一列。'],
    5: ['中階 · 25 格', '增加搜尋與視覺組織需求，必要時依列分段作答。'],
    6: ['中階 · 36 格', '練習持續注意與視空間定位；可安排短暫休息。'],
    7: ['進階 · 49 格', '提升多步驟計畫與工作記憶負荷，鼓勵受試者自行選策略。'],
    8: ['高階 · 64 格', '提高掃描密度及錯誤監控要求，可使用分區或自我核對。'],
    9: ['挑戰 · 81 格', '大量格子整合挑戰，適用於能穩定維持注意與自我修正者。']
  };
  const modeNames = { copy: '照圖排列', memory: '記憶挑戰', puzzle: '圖片拼圖', sudoku: '數獨挑戰' };
  const historyKey = 'ot_visual_grid_history_v1';
  let records = loadHistory();
  let autoTick = 0;
  let delayedHide = 0;
  const state = {
    mode: 'copy', size: 2, pattern: 'heart', target: [], answers: [], pieces: [],
    selectedColor: 1, symbols: false, sound: false, hints: 0, moves: 0,
    elapsed: 0, started: false, startedAt: 0, solved: false, painting: false,
    memoryPhase: 'play', previewEnd: 0, hintEnd: 0, imageSrc: 'demo-art.svg',
    customImageUrl: null, puzzlePick: null, challengeCount: 0
  };

  function loadHistory() { try { const result = JSON.parse(localStorage.getItem(historyKey) || '[]'); return Array.isArray(result) ? result : []; } catch { return []; } }
  function saveHistory() { try { localStorage.setItem(historyKey, JSON.stringify(records.slice(-200))); } catch {} }
  function setFeedback(msg, kind = '') { const el = $('feedback'); el.textContent = msg; el.className = 'feedback' + (kind ? ' ' + kind : ''); }
  function safeTime(seconds) { const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60); return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'); }
  function toastSound() { if (!state.sound) return; try { const ctx = new (window.AudioContext || window.webkitAudioContext)(); const osc = ctx.createOscillator(); const g = ctx.createGain(); osc.type = 'sine'; osc.frequency.value = 620; g.gain.setValueAtTime(0.028, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + .14); osc.connect(g); g.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + .14); osc.onended = () => ctx.close(); } catch {} }
  function makePattern(size, name) {
    if (size === 2) return [1, 2, 3, 4];
    if (size === 3) return [0, 1, 0, 2, 3, 4, 0, 5, 0];
    const data = images[name].data;
    const sampled = [];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const cy = Math.max(0, Math.min(8, Math.floor((y + .5) * 9 / size)));
      const cx = Math.max(0, Math.min(8, Math.floor((x + .5) * 9 / size)));
      sampled.push(charToId[data[cy][cx]] ?? 0);
    }
    return sampled;
  }
  function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  function makePieces(n) {
    const ids = [...Array(n*n)].map((_, i) => i);
    if (ids.length < 2) return ids;
    for (let attempt = 0; attempt < 8; attempt++) { shuffle(ids); if (ids.some((v, i) => v !== i)) break; }
    if (ids.every((v, i) => v === i)) [ids[0], ids[1]] = [ids[1], ids[0]];
    return ids;
  }
  function getCount() {
    if (state.mode === 'sudoku') { const s = SudokuGame.getStats(); return { correct: s.filled, total: s.total, complete: s.complete }; }
    if (state.mode === 'puzzle') return { correct: state.pieces.filter((p, i) => p === i).length, total: state.pieces.length, complete: state.pieces.every((p, i) => p === i) };
    let correct = 0, total = 0, extra = 0;
    state.target.forEach((v, i) => { if (v !== 0) { total++; if (state.answers[i] === v) correct++; } else if (state.answers[i] !== 0) extra++; });
    return { correct, total, complete: correct === total && extra === 0 && total > 0, extra };
  }
  function updateStats() {
    const c = getCount();
    $('progressText').textContent = `${c.correct} / ${c.total}`;
    $('progressFill').style.width = `${c.total ? (c.correct / c.total) * 100 : 0}%`;
    $('progressBar').setAttribute('aria-valuenow', String(c.total ? Math.round(c.correct / c.total * 100) : 0));
    $('timerText').textContent = safeTime(state.elapsed);
    $('hintsText').textContent = String(state.hints);
  }
  function startTimer() { if (!state.started) { state.started = true; state.startedAt = Date.now(); } }
  function stopTimer() { if (state.started) { state.elapsed = Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000)); state.started = false; } }
  function tick() {
    const now = Date.now();
    if (state.started && !state.solved) state.elapsed = Math.floor((now - state.startedAt) / 1000);
    if (state.mode === 'memory' && !state.solved) {
      if (state.memoryPhase === 'preview') {
        const left = Math.max(0, Math.ceil((state.previewEnd - now) / 1000));
        $('memoryCountdown').textContent = String(left);
        if (left <= 0) { state.memoryPhase = 'play'; updateReferenceVisibility(); setFeedback('觀察時間結束！現在回想顏色與位置，開始填色。'); }
      } else if (state.memoryPhase === 'hint' && now >= state.hintEnd) {
        state.memoryPhase = 'play'; updateReferenceVisibility();
      }
    }
    updateStats();
  }
  function updateReferenceVisibility() {
    $('referenceBoard').classList.toggle('is-hidden', state.mode === 'memory' && state.memoryPhase === 'play');
    if (state.mode === 'memory') {
      $('memoryBanner').classList.remove('hidden');
      $('memoryMessage').textContent = state.memoryPhase === 'preview' ? '觀察目標圖案；倒數後會隱藏。' : state.memoryPhase === 'hint' ? '提示中：再看一次圖案。' : '參考圖案已隱藏，請依記憶填色。';
      if (state.memoryPhase !== 'preview') $('memoryCountdown').textContent = state.memoryPhase === 'hint' ? '提示' : '◉';
    } else { $('memoryBanner').classList.add('hidden'); }
  }
  function levelChange() {
    $('levelSelect').value = String(state.size);
    [...document.querySelectorAll('#levelGrid [data-size]')].forEach(el => { const on = Number(el.dataset.size) === state.size; el.classList.toggle('active', on); el.setAttribute('aria-pressed', String(on)); });
    $('levelCaption').textContent = levelTips[state.size][0];
    $('otAdvice').textContent = state.mode === 'sudoku' ? (state.size <= 3 ? '先用行列數獨練習數字辨識、排除與輪流作答。團體可先討論某一列缺什麼數字。' : state.size <= 6 ? '先找缺一格的列，再逐步練習橫向、縱向及宮格排除法。可將團體分為兩隊合作解題。' : '建議先做容易題，利用紙筆或口頭討論確認候選數字；避免以完成時間作為能力判斷。') : levelTips[state.size][1];
    $('sizeTag').textContent = `${state.size} × ${state.size}`;
  }
  function configureMode() {
    const sudoku = state.mode === 'sudoku';
    for (const mode of ['copy','memory','puzzle','sudoku']) {
      const el = $('mode' + mode[0].toUpperCase() + mode.slice(1));
      el.classList.toggle('active', state.mode === mode);
      el.setAttribute('aria-pressed', String(state.mode === mode));
    }
    $('copySettings').classList.toggle('hidden', sudoku || state.mode === 'puzzle');
    $('puzzleSettings').classList.toggle('hidden', state.mode !== 'puzzle');
    $('sudokuSettings').classList.toggle('hidden', !sudoku);
    $('boards').classList.toggle('hidden', sudoku);
    $('visualTools').classList.toggle('hidden', sudoku);
    $('sudokuPanel').classList.toggle('hidden', !sudoku);
    $('memoryTimeWrap').classList.toggle('hidden', state.mode !== 'memory');
    $('toolTitle').textContent = state.mode === 'puzzle' ? '交換圖片方塊' : '選擇顏色';
    $('toolSubtitle').textContent = state.mode === 'puzzle' ? '依序點選兩個格子交換它們的位置' : '選好顏色後，可連續塗上多個方格';
    $('playHeading').textContent = modeNames[state.mode];
    $('playDesc').textContent = sudoku ? '先點選空白格，再輸入數字；每列、每欄不可以重複。' : state.mode === 'copy' ? '看左邊圖案，將相同顏色放到右邊對應位置。' : state.mode === 'memory' ? '先看圖記住位置，畫面隱藏後再完成。' : '點選兩格進行交換，還原成左側完整圖片。';
    $('referenceTitle').textContent = state.mode === 'puzzle' ? '完整照片' : '目標圖案';
    $('workingTitle').textContent = state.mode === 'puzzle' ? '打散的圖片' : '你的作答';
    $('referenceSubtitle').textContent = state.mode === 'puzzle' ? '參考原圖' : '觀察位置與顏色';
    $('workingSubtitle').textContent = state.mode === 'puzzle' ? '點兩格交換' : '選色後點擊填色';
    document.querySelector('.skill-pills').innerHTML = sudoku ? '<span>選擇性注意</span><span>邏輯推理</span><span>工作記憶</span><span>認知彈性</span><span>錯誤監控</span>' : '<span>視覺掃描</span><span>空間定位</span><span>持續注意力</span><span>工作記憶</span><span>問題解決</span>';
    $('guideSteps').innerHTML = sudoku ? '<div><span>1</span><p>先看題目已給的數字。灰底數字不能更改。</p></div><div><span>2</span><p>每一列、每一欄都要有 1 到指定尺寸的數字，且不能重複；有宮格的題目也要遵守宮格規則。</p></div><div><span>3</span><p>點選空格後輸入數字，可以隨時檢查、清除或使用提示。</p></div>' : state.mode === 'puzzle' ? '<div><span>1</span><p>看左邊的完整參考圖片。</p></div><div><span>2</span><p>先點右邊一個圖片方塊，再點另一格交換。</p></div><div><span>3</span><p>把所有方塊放回正確位置，即可完成。</p></div>' : state.mode === 'memory' ? '<div><span>1</span><p>在觀察時間內，記住左邊圖案。</p></div><div><span>2</span><p>圖片隱藏後，選顏色填入右邊格子。</p></div><div><span>3</span><p>想不起來可以使用提示，完成時自動過關。</p></div>' : '<div><span>1</span><p>仔細觀察左側的圖案。</p></div><div><span>2</span><p>選下方顏色，再點右側相應格子。</p></div><div><span>3</span><p>全部填對就能過關；可用橡皮擦修正。</p></div>';
    $('hintBtn').textContent = sudoku ? '✧ 填入一格提示' : state.mode === 'memory' ? '◷ 再看一次' : '✧ 顯示提示';
    $('checkBtn').textContent = '✓ 檢查作答';
    $('nextBtn').textContent = '下一題 →';
    document.querySelector('.stats-row .stat:first-child span').textContent = sudoku ? '已填入空格' : '完成進度';
    $('completeDescription').textContent = sudoku ? '恭喜！數字排列全部正確。' : '每一格都找到正確位置了。';
  }
  function clearHints() { clearTimeout(delayedHide); document.querySelectorAll('.cell.hint,.cell.mistake').forEach(el => { el.classList.remove('hint', 'mistake'); }); }
  function paintVisual(cell, value) {
    const found = palette.find(p => p.id === value);
    cell.classList.toggle('empty', !found);
    cell.style.backgroundColor = found ? found.hex : '#fff';
    const symbol = state.symbols && found ? `<span class="cell-symbol" aria-hidden="true">${found.mark}</span>` : '';
    cell.innerHTML = symbol;
    if (found) cell.title = found.name;
    else cell.title = '空白';
  }
  function createReferenceBoard() {
    const container = $('referenceBoard'); container.innerHTML = ''; container.style.gridTemplateColumns = `repeat(${state.size}, minmax(0,1fr))`;
    container.classList.toggle('puzzle-reference', state.mode === 'puzzle');
    if (state.mode === 'puzzle') {
      container.style.backgroundImage = `url("${state.imageSrc}")`;
      container.style.backgroundSize = 'cover';
      container.style.backgroundPosition = 'center';
      return;
    }
    container.style.backgroundImage = 'none';
    for (let i = 0; i < state.target.length; i++) {
      const cell = document.createElement('div'); cell.className = 'cell'; paintVisual(cell, state.target[i]);
      cell.setAttribute('aria-label', `第${Math.floor(i / state.size) + 1}列第${i % state.size + 1}行：${palette.find(p => p.id === state.target[i])?.name || '空白'}`);
      container.appendChild(cell);
    }
  }
  function createWorkingBoard() {
    const container = $('workingBoard'); container.innerHTML = ''; container.style.gridTemplateColumns = `repeat(${state.size}, minmax(0,1fr))`;
    for (let i = 0; i < state.size * state.size; i++) {
      const cell = document.createElement('button');
      cell.type = 'button'; cell.className = 'cell'; cell.dataset.idx = String(i);
      if (state.mode === 'puzzle') renderPiece(cell, state.pieces[i]);
      else { paintVisual(cell, state.answers[i]); cell.setAttribute('aria-label', `第${Math.floor(i / state.size) + 1}列第${i % state.size + 1}行，填入顏色`); }
      container.appendChild(cell);
    }
  }
  function renderPiece(cell, pieceId) {
    const n = state.size, x = pieceId % n, y = Math.floor(pieceId / n);
    cell.className = 'cell puzzle-cell';
    cell.style.backgroundImage = `url("${state.imageSrc}")`;
    cell.style.backgroundSize = `${n * 100}% ${n * 100}%`;
    cell.style.backgroundPosition = `${x / (n-1) * 100}% ${y / (n-1) * 100}%`;
    cell.classList.toggle('fixed', Number(cell.dataset.idx) === pieceId);
    cell.classList.toggle('selected', state.puzzlePick === Number(cell.dataset.idx));
    cell.setAttribute('aria-label', `第${Number(cell.dataset.idx) + 1}格，圖片碎片${pieceId + 1}`);
  }
  function renderPalette() {
    const root = $('palette'); root.innerHTML = '';
    root.classList.toggle('hidden', state.mode === 'puzzle');
    if (state.mode === 'puzzle') return;
    for (const p of palette) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'paint-color'; button.dataset.color = String(p.id);
      button.innerHTML = `<span class="color-swatch" style="background-color:${p.hex}">${state.symbols ? p.mark : ''}</span><span>${p.name}</span>`;
      button.addEventListener('click', () => { state.selectedColor = p.id; updateSelectedColor(); });
      root.appendChild(button);
    }
    const erase = document.createElement('button'); erase.type = 'button'; erase.className = 'paint-color erase'; erase.dataset.color = '0'; erase.innerHTML = '<span class="color-swatch">⌫</span><span>橡皮擦</span>';
    erase.addEventListener('click', () => { state.selectedColor = 0; updateSelectedColor(); }); root.appendChild(erase); updateSelectedColor();
  }
  function updateSelectedColor() { document.querySelectorAll('[data-color]').forEach(el => { const on = Number(el.dataset.color) === state.selectedColor; el.classList.toggle('active', on); el.setAttribute('aria-pressed', String(on)); }); }
  function newGame() {
    state.challengeCount++;
    state.solved = false; state.hints = 0; state.moves = 0; state.elapsed = 0; state.started = false;
    state.puzzlePick = null; state.painting = false; clearHints(); $('completeOverlay').classList.add('hidden');
    state.memoryPhase = state.mode === 'memory' ? 'preview' : 'play';
    state.previewEnd = Date.now() + Number($('memorySeconds').value) * 1000;
    if (state.mode === 'sudoku') {
      levelChange(); configureMode(); SudokuGame.newGame(state.size, $('sudokuDifficulty').value); updateStats();
      setFeedback('選擇空格，按下方數字鍵填入。想不到時可以先找某列缺少的數字。'); return;
    }
    state.target = makePattern(state.size, state.pattern);
    state.answers = Array(state.size * state.size).fill(0);
    state.pieces = makePieces(state.size);
    levelChange(); configureMode(); createReferenceBoard(); createWorkingBoard(); renderPalette(); updateReferenceVisibility(); updateStats();
    setFeedback(state.mode === 'puzzle' ? '觀察完整照片，連續點選兩個方塊就能交換。' : state.mode === 'memory' ? '先仔細觀察左側圖案；倒數後開始填色。' : '先選顏色，再點右側格子；需要時可使用提示。');
  }
  function usePaint(index) {
    if (state.mode === 'puzzle' || state.mode === 'sudoku' || state.solved) return;
    if (state.mode === 'memory' && state.memoryPhase === 'preview') { setFeedback('現在先觀察圖案；倒數結束後再開始填色。', 'warn'); return; }
    if (!Number.isInteger(index) || index < 0 || index >= state.answers.length) return;
    if (state.answers[index] === state.selectedColor) return;
    startTimer(); state.moves++; state.answers[index] = state.selectedColor;
    const cell = $('workingBoard').children[index]; paintVisual(cell, state.selectedColor); cell.setAttribute('aria-label', `第${Math.floor(index/state.size) + 1}列第${index%state.size+1}行，${palette.find(p => p.id === state.selectedColor)?.name || '空白'}`);
    clearHints(); updateStats(); toastSound(); checkSolved();
  }
  function usePuzzle(index) {
    if (state.mode !== 'puzzle' || state.solved) return;
    clearHints();
    if (state.puzzlePick === null) { state.puzzlePick = index; renderPiece($('workingBoard').children[index], state.pieces[index]); setFeedback('已選擇第一格，請再選一格來交換位置。'); return; }
    const previous = state.puzzlePick; state.puzzlePick = null;
    if (index === previous) { renderPiece($('workingBoard').children[index], state.pieces[index]); setFeedback('已取消選取；請選兩個不同的格子。'); return; }
    startTimer(); state.moves++;
    [state.pieces[index], state.pieces[previous]] = [state.pieces[previous], state.pieces[index]];
    renderPiece($('workingBoard').children[index], state.pieces[index]); renderPiece($('workingBoard').children[previous], state.pieces[previous]);
    updateStats(); toastSound(); checkSolved();
    if (!state.solved) setFeedback('交換成功！繼續觀察整張圖，找出適合的位置。', 'good');
  }
  function checkSolved() {
    if (state.solved || !getCount().complete) return;
    state.solved = true; stopTimer(); updateStats(); setFeedback('太棒了，這一題完成！', 'good'); toastSound();
    const record = { datetime: new Date().toISOString(), mode: modeNames[state.mode], grid: `${state.size}×${state.size}`, subject: state.mode === 'sudoku' ? $('sudokuDifficulty').selectedOptions[0].textContent : state.mode === 'puzzle' ? state.customImageUrl ? '自訂照片' : '示範圖片' : images[state.pattern].name, seconds: state.elapsed, hints: state.hints, moves: state.moves };
    records.push(record); records = records.slice(-200); saveHistory(); renderHistory();
    $('resultSize').textContent = record.grid;
    $('resultTime').textContent = safeTime(record.seconds);
    $('resultHint').textContent = `${record.hints} 次提示`;
    $('completeOverlay').classList.remove('hidden'); $('modalNextBtn').focus();
  }
  function hint() {
    if (state.solved) { setFeedback('這一題已經完成，可以開始下一題。', 'good'); return; }
    if (state.mode === 'sudoku') {
      state.hints++; const worked = SudokuGame.hint(); if (!worked) state.hints--;
      updateStats(); if (worked) toastSound(); else setFeedback('這一題沒有需要提示的空格。'); return;
    }
    if (state.mode === 'memory') {
      if (state.memoryPhase === 'preview') { setFeedback('現在就是觀察時間，請先記住圖案。'); return; }
      state.hints++; state.memoryPhase = 'hint'; state.hintEnd = Date.now() + 5000; updateReferenceVisibility(); setFeedback('目標圖案已重新顯示 5 秒，看看還缺哪幾格。', 'good'); updateStats(); return;
    }
    const board = $('workingBoard');
    if (state.mode === 'puzzle') {
      const wrong = state.pieces.findIndex((v, i) => v !== i);
      if (wrong < 0) return;
      const other = state.pieces.indexOf(wrong);
      state.hints++; board.children[wrong].classList.add('hint'); if (other >= 0) board.children[other].classList.add('hint');
      setFeedback('黃色框框標出一個待修正的位置，以及它需要的圖片碎片。');
    } else {
      const wrong = state.target.findIndex((value, i) => value !== state.answers[i] && value !== 0);
      if (wrong < 0) { setFeedback('有多餘的顏色！用橡皮擦清掉非圖案區域。', 'warn'); return; }
      state.hints++; board.children[wrong].classList.add('hint');
      const color = palette.find(p => p.id === state.target[wrong]);
      setFeedback(`請看看黃色框框：這格應填「${color?.name || '正確顏色'}」。`, 'good');
    }
    updateStats(); clearTimeout(delayedHide); delayedHide = setTimeout(clearHints, 5500);
  }
  function checkAnswer() {
    if (state.mode === 'sudoku') {
      if (state.solved) { setFeedback('這一題已經完成。', 'good'); return; }
      const a = SudokuGame.check();
      if (a.complete) checkSolved();
      else setFeedback(a.wrong ? `目前有 ${a.wrong} 格需要修正；請看棋盤上的紅色標記。` : `已填的 ${a.filled} 格正確，剩餘 ${a.total-a.filled} 格。`, a.wrong ? 'warn':'good');
      return;
    }
    clearHints(); const c = getCount();
    if (state.solved) { setFeedback('已完成全部挑戰！', 'good'); return; }
    if (state.mode === 'memory' && state.memoryPhase === 'preview') { setFeedback('請等觀察結束後再檢查。'); return; }
    const wrong = [];
    if (state.mode === 'puzzle') state.pieces.forEach((value, i) => { if (value !== i) wrong.push(i); });
    else state.target.forEach((value, i) => { if (state.answers[i] !== value) wrong.push(i); });
    wrong.forEach(i => $('workingBoard').children[i]?.classList.add('mistake'));
    if (!wrong.length) { checkSolved(); return; }
    setFeedback(`已找到 ${c.correct} / ${c.total} 個正確位置。紅框標示 ${wrong.length} 格需要調整。`, 'warn');
    clearTimeout(delayedHide); delayedHide = setTimeout(clearHints, 4500);
  }
  function renderHistory() {
    $('sessionCount').textContent = `${records.length} 筆`;
    const last = records.at(-1);
    $('lastRecord').textContent = last ? `最近一次：${last.mode} ${last.grid}，${safeTime(last.seconds)}，使用 ${last.hints} 次提示。` : '尚無完成紀錄。';
    $('exportBtn').disabled = records.length === 0;
  }
  function nextChallenge() {
    if (state.mode === 'sudoku') {newGame();return;}
    if (state.mode !== 'puzzle') { const names = Object.keys(images); state.pattern = names[(names.indexOf(state.pattern) + 1) % names.length]; $('patternSelect').value = state.pattern; }
    newGame();
  }
  function exportHistory() {
    if (!records.length) { setFeedback('目前沒有完成紀錄可匯出。'); return; }
    const headings = ['完成時間', '模式', '格子', '題目', '秒數', '提示次數', '操作次數'];
    const rows = records.map(r => [r.datetime, r.mode, r.grid, r.subject, r.seconds, r.hints, r.moves]);
    function csvCell(value) { let str = String(value ?? ''); if (/^[=+@\-\t\r]/.test(str)) str = "'" + str; return '"' + str.replace(/"/g, '""') + '"'; }
    const csv = '\ufeff' + [headings, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = '格子遊戲_活動紀錄_' + new Date().toISOString().slice(0,10) + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function loadUserImage(file) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) { setFeedback('請選擇 JPG、PNG、WebP 或 GIF 格式的圖片。', 'warn'); return; }
    if (file.size > 15 * 1024 * 1024) { setFeedback('圖片超過 15MB，請改選較小的檔案。', 'warn'); return; }
    if (state.customImageUrl) URL.revokeObjectURL(state.customImageUrl);
    state.customImageUrl = URL.createObjectURL(file); state.imageSrc = state.customImageUrl; state.mode = 'puzzle'; newGame();
    setFeedback('已套用自訂照片！圖片僅在此裝置處理，不會上傳。', 'good');
  }
  function registerEvents() {
    for (const mode of ['copy', 'memory', 'puzzle', 'sudoku']) $('mode' + mode[0].toUpperCase() + mode.slice(1)).addEventListener('click', () => { if (state.mode !== mode) { state.mode = mode; newGame(); } });
    document.querySelectorAll('#levelGrid [data-size]').forEach(b => b.addEventListener('click', () => { const n = Number(b.dataset.size); if (n !== state.size) { state.size = n; newGame(); } }));
    $('levelSelect').addEventListener('change', e => { state.size = Number(e.target.value); newGame(); });
    $('patternSelect').addEventListener('change', e => { state.pattern = e.target.value; newGame(); });
    $('memorySeconds').addEventListener('change', () => { if (state.mode === 'memory') newGame(); });
    $('sudokuDifficulty').addEventListener('change', () => { if (state.mode === 'sudoku') newGame(); });
    $('symbolToggle').addEventListener('change', e => { state.symbols = e.target.checked; createReferenceBoard(); createWorkingBoard(); renderPalette(); updateReferenceVisibility(); });
    $('soundToggle').addEventListener('change', e => { state.sound = e.target.checked; });
    $('newGameBtn').addEventListener('click', newGame);
    $('resetBtn').addEventListener('click', () => { if (state.mode === 'sudoku') {
      state.solved=false;state.started=false;state.elapsed=0;state.moves=0;state.hints=0; SudokuGame.restart();
      $('completeOverlay').classList.add('hidden');updateStats();setFeedback('已清空你的數字，題目原有線索不變。');
    } else { newGame(); setFeedback('已重新開始此題。'); } });
    $('hintBtn').addEventListener('click', hint);
    $('checkBtn').addEventListener('click', checkAnswer);
    $('nextBtn').addEventListener('click', nextChallenge);
    $('modalNextBtn').addEventListener('click', nextChallenge);
    $('modalCloseBtn').addEventListener('click', () => { $('completeOverlay').classList.add('hidden'); $('nextBtn').focus(); });
    $('exportBtn').addEventListener('click', exportHistory);
    $('clearHistoryBtn').addEventListener('click', () => { if (!records.length) return; if (confirm('確定清除這台裝置儲存的所有活動紀錄？此操作無法復原。')) { records = []; saveHistory(); renderHistory(); setFeedback('本機活動紀錄已清除。'); } });
    $('imageFile').addEventListener('change', e => { loadUserImage(e.target.files?.[0]); e.target.value = ''; });
    $('defaultArtBtn').addEventListener('click', () => { if (state.customImageUrl) URL.revokeObjectURL(state.customImageUrl); state.customImageUrl = null; state.imageSrc = 'demo-art.svg'; newGame(); });
    $('fullscreenBtn').addEventListener('click', async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { setFeedback('此瀏覽器目前不支援全螢幕，仍可正常操作遊戲。'); } });
    const board = $('workingBoard');
    board.addEventListener('click', e => {
      const c = e.target.closest('button.cell'); if (!c || !board.contains(c)) return;
      if (state.mode === 'puzzle') usePuzzle(Number(c.dataset.idx)); else usePaint(Number(c.dataset.idx));
    });
    board.addEventListener('pointerdown', e => {
      if (state.mode === 'puzzle' || e.button !== 0) return;
      const cell = e.target.closest('button.cell'); if (!cell || !board.contains(cell)) return;
      state.painting = true; usePaint(Number(cell.dataset.idx));
      try { board.setPointerCapture(e.pointerId); } catch {}
    });
    board.addEventListener('pointermove', e => {
      if (!state.painting || state.mode === 'puzzle') return;
      const target = document.elementFromPoint(e.clientX, e.clientY);
      const cell = target?.closest('button.cell'); if (cell && board.contains(cell)) usePaint(Number(cell.dataset.idx));
    });
    const endPaint = () => { state.painting = false; };
    board.addEventListener('pointerup', endPaint); board.addEventListener('pointercancel', endPaint); window.addEventListener('pointerup', endPaint);
  }
  SudokuGame.init({
    onInput: () => { if (state.mode !== 'sudoku'||state.solved) return; startTimer();state.moves++;updateStats(); },
    onSolved: () => { if (state.mode === 'sudoku') checkSolved(); }
  });
  registerEvents(); renderHistory(); newGame();
  autoTick = window.setInterval(tick, 250);
})();
