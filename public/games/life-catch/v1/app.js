(() => {
  'use strict';
  const W = 960, H = 540, CATCH_Y = 424;
  const LEVELS = Object.freeze([
    { name: '入門', seconds: 85, speed: 115, bombs: 0, interval: 2.25, note: '固定練習「左、右、接住」，只要接到就給予正向回饋。建議大接物籃與落點提示都開啟。' },
    { name: '基礎', seconds: 70, speed: 145, bombs: 0, interval: 1.95, note: '延續相同規則，增加移動速度。教師可提示「看上面、走過去、等它掉下來」。' },
    { name: '初階', seconds: 60, speed: 180, bombs: 5, interval: 1.6, note: '第一次加入炸彈。開始前先示範：接住一般物品，看到炸彈要移開。' },
    { name: '進階', seconds: 50, speed: 225, bombs: 10, interval: 1.35, note: '同時留意掉落位置與炸彈，適合能維持規則、具備抑制控制能力的參與者。' },
    { name: '高階', seconds: 35, speed: 280, bombs: 15, interval: 1.05, note: '短時間高密度刺激。若表現明顯下降或焦躁，直接退回上一級，不強求挑戰。' }
  ]);
  const CATEGORIES = {
    daily: [{ icon: '🧼', name: '肥皂' }, { icon: '🪥', name: '牙刷' }, { icon: '🧴', name: '洗髮精' }, { icon: '🧻', name: '衛生紙' }, { icon: '🧸', name: '玩具' }, { icon: '🧦', name: '襪子' }, { icon: '🧢', name: '帽子' }, { icon: '🪮', name: '梳子' }, { icon: '☂️', name: '雨傘' }, { icon: '🧹', name: '掃把' }],
    food: [{ icon: '🍚', name: '白飯' }, { icon: '🍙', name: '飯糰' }, { icon: '🥪', name: '三明治' }, { icon: '🥚', name: '雞蛋' }, { icon: '🍞', name: '麵包' }, { icon: '🍜', name: '麵' }, { icon: '🍱', name: '便當' }, { icon: '🥟', name: '水餃' }, { icon: '🥕', name: '紅蘿蔔' }],
    snack: [{ icon: '🍪', name: '餅乾' }, { icon: '🍩', name: '甜甜圈' }, { icon: '🧁', name: '杯子蛋糕' }, { icon: '🍰', name: '蛋糕' }, { icon: '🍿', name: '爆米花' }, { icon: '🍬', name: '糖果' }, { icon: '🍮', name: '布丁' }, { icon: '🍫', name: '巧克力' }],
    ball: [{ icon: '⚽', name: '足球' }, { icon: '🏀', name: '籃球' }, { icon: '🏐', name: '排球' }, { icon: '🏈', name: '橄欖球' }, { icon: '⚾', name: '棒球' }, { icon: '🥎', name: '壘球' }, { icon: '🎾', name: '網球' }, { icon: '🏓', name: '桌球' }],
    fruit: [{ icon: '🍎', name: '蘋果' }, { icon: '🍌', name: '香蕉' }, { icon: '🍇', name: '葡萄' }, { icon: '🍊', name: '橘子' }, { icon: '🍉', name: '西瓜' }, { icon: '🍓', name: '草莓' }, { icon: '🍍', name: '鳳梨' }, { icon: '🥝', name: '奇異果' }, { icon: '🍐', name: '梨子' }]
  };
  const $ = (id) => document.getElementById(id);
  const canvas = $('gameCanvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) { $('stageOverlay').textContent = '瀏覽器不支援遊戲畫布，請改用較新的 Chrome、Edge 或 Safari。'; return; }
  const state = {
    phase: 'ready', level: 0, elapsed: 0, score: 0, caught: 0, missed: 0,
    bombHits: 0, bombAvoids: 0, bombsSpawned: 0, items: [], bombTimes: [], nextBomb: 0,
    nextNormal: .8, playerX: W / 2, left: false, right: false, pointerActive: false,
    config: null, feedbackUntil: 0, feedbackType: '', feedbackText: '',
    audioCtx: null, lastTs: 0, endedAt: null, lastResult: null, drawTick: 0
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const random = (min, max) => Math.random() * (max - min) + min;

  function currentConfig() {
    return {
      ...LEVELS[state.level], category: $('categorySelect').value,
      wide: $('wideBasket').checked, guide: $('guideLines').checked,
      sound: $('soundToggle').checked, team: $('teamSelect').value
    };
  }
  function updatePreset() {
    const level = LEVELS[state.level];
    document.querySelectorAll('.level-card').forEach((button) => {
      const selected = Number(button.dataset.level) === state.level;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    $('speedLabel').textContent = `${state.level < 2 ? '慢速' : state.level === 2 ? '中速' : '快速'} · ${level.speed} px/秒`;
    $('durationLabel').textContent = `${level.seconds} 秒`;
    $('bombLabel').textContent = `${level.bombs} 顆`;
    $('coachNote').textContent = level.note;
    if (state.phase === 'ready') updateHud();
  }
  function updateHud() {
    const cfg = state.config || LEVELS[state.level];
    $('timeText').innerHTML = `${Math.max(0, Math.ceil(cfg.seconds - state.elapsed))}<small> 秒</small>`;
    $('scoreText').innerHTML = `${state.score}<small> 分</small>`;
    $('caughtText').innerHTML = `${state.caught}<small> 個</small>`;
    $('bombText').textContent = `${state.bombsSpawned} / ${cfg.bombs}`;
  }
  function showStatus(label, style = '') {
    const el = $('gameStatus'); el.textContent = label; el.className = `status-label ${style}`;
  }
  function scheduleBombs(config) {
    if (!config.bombs) return [];
    // Every preset bomb is scheduled once, early enough to visibly enter the playfield.
    const first = 3.1;
    const last = config.seconds - (CATCH_Y + 70) / config.speed - .5;
    const stride = (last - first) / config.bombs;
    const times = [];
    for (let i = 0; i < config.bombs; i++) {
      const center = first + (i + .5) * stride;
      times.push(clamp(center + random(-.3, .3) * stride, first, last));
    }
    return times.sort((a, b) => a - b);
  }
  function startGame() {
    if ($('resultsDialog').open) $('resultsDialog').close();
    state.config = currentConfig();
    state.phase = 'playing'; state.elapsed = 0; state.score = 0; state.caught = 0;
    state.missed = 0; state.bombHits = 0; state.bombAvoids = 0;
    state.bombsSpawned = 0; state.items = []; state.nextBomb = 0;
    state.bombTimes = scheduleBombs(state.config); state.nextNormal = .5;
    state.playerX = W / 2; state.left = false; state.right = false;
    state.pointerActive = false; state.lastResult = null; state.lastTs = 0;
    state.feedbackUntil = 0; state.endedAt = null;
    $('stageOverlay').classList.add('hidden');
    $('pauseButton').disabled = false; $('pauseButton').textContent = '⏸ 暫停';
    $('exportButton').disabled = true;
    $('summaryNote').textContent = '遊戲進行中。結束後可匯出匿名成績。';
    for (const id of ['statCaught','statMissed','statBombs','statAccuracy']) $(id).textContent = '—';
    showStatus(`進行中 · ${state.config.name}`, 'running'); updateHud();
    canvas.focus({ preventScroll: true });
  }
  function setPaused(paused) {
    if (paused && state.phase === 'playing') {
      state.phase = 'paused'; state.left = false; state.right = false;
      $('pauseButton').textContent = '▶ 繼續'; showStatus('遊戲暫停', 'paused');
      const box = $('stageOverlay'); box.classList.remove('hidden');
      box.querySelector('h2').textContent = '遊戲暫停中';
      box.querySelector('p').innerHTML = '可以休息一下，再繼續接物！';
      $('overlayStart').innerHTML = '繼續遊戲 <span>→</span>';
    } else if (!paused && state.phase === 'paused') {
      state.phase = 'playing'; state.lastTs = 0;
      $('pauseButton').textContent = '⏸ 暫停'; showStatus(`進行中 · ${state.config.name}`, 'running');
      $('stageOverlay').classList.add('hidden'); canvas.focus({ preventScroll: true });
    }
  }
  function syncReadyOverlay() {
    const box = $('stageOverlay'); box.classList.remove('hidden');
    box.querySelector('h2').textContent = '準備好接東西了嗎？';
    box.querySelector('p').innerHTML = '移動角色，接住掉下來的物品！<br>看見 💣 就記得避開它。';
    $('overlayStart').innerHTML = '開始遊戲 <span>→</span>';
  }
  function audioCue(kind) {
    if (!state.config?.sound) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!state.audioCtx) state.audioCtx = new Ctx();
      if (state.audioCtx.state === 'suspended') void state.audioCtx.resume();
      const t = state.audioCtx.currentTime;
      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(kind === 'good' ? 660 : 260, t);
      if (kind === 'good') osc.frequency.exponentialRampToValueAtTime(900, t + .12);
      gain.gain.setValueAtTime(.0001, t);
      gain.gain.exponentialRampToValueAtTime(.085, t + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, t + .18);
      osc.connect(gain).connect(state.audioCtx.destination);
      osc.start(t); osc.stop(t + .19);
    } catch (_) { /* audio is optional */ }
  }
  function feedback(message, kind = 'good') {
    const el = $('feedback'); el.textContent = message; el.className = `feedback visible ${kind}`;
    state.feedbackUntil = performance.now() + 650;
    if (kind !== 'neutral') audioCue(kind);
  }
  function spawn(isBomb = false) {
    const cfg = state.config;
    let x = random(74, W - 74);
    // Separate recent falling objects so their silhouettes remain readable.
    const recent = state.items.filter(item => item.y < 105);
    for (let i = 0; i < 10 && recent.some(item => Math.abs(item.x - x) < 90); i++) x = random(74, W - 74);
    let icon, name;
    if (isBomb) { icon = '💣'; name = '避開'; state.bombsSpawned++; }
    else {
      const pool = cfg.category === 'all' ? Object.values(CATEGORIES).flat() : CATEGORIES[cfg.category];
      const item = pool[Math.floor(Math.random() * pool.length)]; icon = item.icon; name = item.name;
    }
    state.items.push({ x, y: -55, icon, name, isBomb, speed: cfg.speed, caught: false });
  }
  function collide(item) {
    const half = state.config.wide ? 96 : 68;
    return Math.abs(item.x - state.playerX) < half + 15;
  }
  function settle(item) {
    if (item.isBomb) {
      if (collide(item)) {
        state.bombHits++;
        state.score = Math.max(0, state.score - 20);
        feedback('避開炸彈！−20', 'bad');
      } else state.bombAvoids++;
    } else if (collide(item)) {
      state.caught++; state.score += 10;
      feedback('接到了！＋10', 'good');
    } else {
      state.missed++;
      if (state.caught === 0 && state.missed <= 2) feedback('再試一次！', 'neutral');
    }
  }
  function update(dt) {
    const cfg = state.config;
    state.elapsed = Math.min(cfg.seconds, state.elapsed + dt);
    if (state.left && !state.right) state.playerX -= dt * 530;
    if (state.right && !state.left) state.playerX += dt * 530;
    const bound = cfg.wide ? 101 : 75;
    state.playerX = clamp(state.playerX, bound, W - bound);
    while (state.elapsed >= state.nextNormal) {
      spawn(false);
      state.nextNormal += cfg.interval;
    }
    while (state.nextBomb < state.bombTimes.length && state.elapsed >= state.bombTimes[state.nextBomb]) {
      spawn(true); state.nextBomb++;
    }
    const survivors = [];
    for (const item of state.items) {
      item.y += dt * item.speed;
      if (item.y >= CATCH_Y) settle(item);
      else survivors.push(item);
    }
    state.items = survivors;
    if (state.elapsed >= cfg.seconds) finishGame();
    updateHud();
  }
  function finishGame() {
    if (state.phase !== 'playing') return;
    state.phase = 'ended'; state.left = false; state.right = false; state.endedAt = new Date();
    const cfg = state.config;
    const attempts = state.caught + state.missed;
    const accuracy = attempts ? Math.round(100 * state.caught / attempts) : 0;
    state.lastResult = {
      date: state.endedAt.toLocaleString('zh-TW'), team: cfg.team, level: cfg.name,
      category: cfg.category, speed: cfg.speed, seconds: cfg.seconds,
      bombsTarget: cfg.bombs, bombsSpawned: state.bombsSpawned,
      caught: state.caught, missed: state.missed, bombHits: state.bombHits,
      bombAvoids: state.bombAvoids, accuracy, score: state.score,
      wideBasket: cfg.wide ? '是' : '否', guideLines: cfg.guide ? '是' : '否'
    };
    showStatus('本局完成');
    $('pauseButton').disabled = true;
    $('statCaught').textContent = String(state.caught);
    $('statMissed').textContent = String(state.missed);
    $('statBombs').textContent = String(state.bombHits);
    $('statAccuracy').textContent = `${accuracy}%`;
    $('summaryNote').textContent = `${cfg.team}｜${cfg.name}，投放 ${state.bombsSpawned}/${cfg.bombs} 顆炸彈，避開 ${state.bombAvoids} 顆；只計算已到達接物高度的一般物品。`;
    $('exportButton').disabled = false;
    $('resultScore').textContent = String(state.score);
    $('resultCaught').textContent = String(state.caught);
    $('resultMissed').textContent = String(state.missed);
    $('resultBombs').textContent = String(state.bombHits);
    $('resultDescription').textContent = `${cfg.team} · ${cfg.name}（${cfg.seconds} 秒）｜接物成功率 ${accuracy}%`;
    if (!$('resultsDialog').open) $('resultsDialog').showModal();
  }
  function exportCsv() {
    const result = state.lastResult;
    if (!result) return;
    const rows = [
      ['日期','組別','難度','分類','速度(px/s)','時間(秒)','預定炸彈數','已投放炸彈數','接住物品','漏接物品','接到炸彈','避開炸彈','接物成功率(%)','總分','大接物籃','落點提示'],
      [result.date,result.team,result.level,result.category,result.speed,result.seconds,result.bombsTarget,result.bombsSpawned,result.caught,result.missed,result.bombHits,result.bombAvoids,result.accuracy,result.score,result.wideBasket,result.guideLines]
    ];
    const csv = '\ufeff' + rows.map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url;
    link.download = `生活接接樂_${result.level}_${state.endedAt.getFullYear()}-${String(state.endedAt.getMonth()+1).padStart(2,'0')}-${String(state.endedAt.getDate()).padStart(2,'0')}.csv`;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }
  function rounded(x,y,w,h,r,fill,stroke,width=1){
    ctx.beginPath(); ctx.roundRect(x,y,w,h,r); if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function cloud(x,y,scale=1){
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale); ctx.fillStyle='rgba(255,255,255,.64)';
    ctx.beginPath();ctx.ellipse(-28,10,27,15,0,0,Math.PI*2);ctx.ellipse(0,0,33,23,0,0,Math.PI*2);ctx.ellipse(31,11,30,15,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawBackground(){
    let grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#a5ddec');grad.addColorStop(.68,'#e4f8e2');grad.addColorStop(1,'#f0f9da');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(255,239,181,.9)';ctx.beginPath();ctx.arc(833,91,46,0,Math.PI*2);ctx.fill();
    cloud(155,85,.95);cloud(440,145,.62);cloud(675,57,.7);
    ctx.fillStyle='#a9d7a7';ctx.beginPath();ctx.ellipse(153,518,300,130,0,Math.PI,Math.PI*2);ctx.ellipse(690,529,440,160,0,Math.PI,Math.PI*2);ctx.fill();
    ctx.fillStyle='#87c794';ctx.beginPath();ctx.ellipse(60,555,310,112,0,Math.PI,Math.PI*2);ctx.ellipse(530,563,370,115,0,Math.PI,Math.PI*2);ctx.ellipse(948,550,280,102,0,Math.PI,Math.PI*2);ctx.fill();
    rounded(0,500,W,40,0,'#c4e7b2');
    ctx.strokeStyle='#acd39f';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,498);ctx.lineTo(W,498);ctx.stroke();
    for (const [x,y] of [[115,478],[296,494],[728,482],[853,495]]) {
      ctx.strokeStyle='#4b9968';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-17);ctx.stroke();
      ctx.fillStyle='#fff5cc';ctx.beginPath();ctx.arc(x,y-19,8,0,Math.PI*2);ctx.fill();
      for(let a=0;a<5;a++){ctx.fillStyle='#fffdf3';ctx.beginPath();ctx.arc(x+Math.cos(a*2*Math.PI/5)*7,y-19+Math.sin(a*2*Math.PI/5)*7,5,0,Math.PI*2);ctx.fill();}
    }
    rounded(18,16,283,46,13,'rgba(255,255,255,.79)');
    ctx.textAlign='left';ctx.fillStyle='#3d7464';ctx.font='bold 22px "Microsoft JhengHei",sans-serif';ctx.fillText('🧺 接住物品 ＋10',34,46);
    if ((state.config || LEVELS[state.level]).bombs) {
      rounded(309,16,245,46,13,'rgba(255,248,224,.9)');ctx.fillStyle='#a66e43';ctx.fillText('💣 避開炸彈',323,46);
    }
  }
  function drawGuide(item){
    if (!(state.config?.guide)) return;
    ctx.save();ctx.setLineDash([9,12]);ctx.lineWidth=3;ctx.strokeStyle=item.isBomb?'rgba(177,111,78,.36)':'rgba(52,128,96,.29)';
    ctx.beginPath();ctx.moveTo(item.x,Math.max(56,item.y+34));ctx.lineTo(item.x,CATCH_Y+8);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=item.isBomb?'rgba(219,136,104,.23)':'rgba(75,164,113,.18)';
    ctx.beginPath();ctx.ellipse(item.x,CATCH_Y+3,38,8,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawItem(item){
    ctx.save();
    ctx.shadowColor='rgba(48,83,70,.19)';ctx.shadowBlur=13;ctx.shadowOffsetY=5;
    rounded(item.x-36,item.y-35,72,82,17,item.isBomb?'#fff0d8':'#ffffff');
    ctx.shadowColor='transparent';
    if(item.isBomb) rounded(item.x-36,item.y-35,72,82,17,null,'#ec9b6f',3);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='48px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';ctx.fillText(item.icon,item.x,item.y+1);
    ctx.fillStyle=item.isBomb?'#b95941':'#4a7863';ctx.font='bold 15px "Microsoft JhengHei",sans-serif';
    ctx.fillText(item.name,item.x,item.y+31);ctx.restore();
  }
  function drawPlayer(){
    const x=state.playerX, y=462, half=state.config?.wide?96:68;
    ctx.save();ctx.translate(x,0);
    // Feet and overalls are simple, highly visible geometric shapes.
    ctx.strokeStyle='#436a69';ctx.lineWidth=11;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-16,y+18);ctx.lineTo(-20,501);ctx.moveTo(16,y+18);ctx.lineTo(20,501);ctx.stroke();
    ctx.fillStyle='#345a55';ctx.beginPath();ctx.ellipse(-26,504,17,6,0,0,Math.PI*2);ctx.ellipse(26,504,17,6,0,0,Math.PI*2);ctx.fill();
    rounded(-31,y-30,62,57,20,'#438e84');
    ctx.strokeStyle='#e9b78d';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(-25,y-21);ctx.lineTo(-half+14,441);ctx.moveTo(25,y-21);ctx.lineTo(half-14,441);ctx.stroke();
    ctx.fillStyle='#f5c9a6';ctx.beginPath();ctx.arc(0,y-61,32,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#664c46';ctx.beginPath();ctx.arc(0,y-71,33,Math.PI,2*Math.PI);ctx.lineTo(31,y-56);ctx.lineTo(24,y-71);ctx.lineTo(-17,y-79);ctx.lineTo(-31,y-57);ctx.fill();
    ctx.fillStyle='#463b37';ctx.beginPath();ctx.arc(-10,y-59,2.8,0,Math.PI*2);ctx.arc(10,y-59,2.8,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#b35f5e';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,y-53,7,.15,Math.PI-.15);ctx.stroke();
    // Wide basket is visually wider, mirroring its actual hit box.
    ctx.shadowColor='rgba(30,79,57,.19)';ctx.shadowBlur=7;ctx.shadowOffsetY=4;
    rounded(-half,417,half*2,38,11,'#ddad70','#9d653f',3);
    ctx.shadowColor='transparent';
    ctx.strokeStyle='#b37c4d';ctx.lineWidth=2.3;ctx.beginPath();ctx.moveTo(-half+6,427);ctx.lineTo(half-6,444);ctx.moveTo(half-6,427);ctx.lineTo(-half+6,444);ctx.stroke();
    rounded(-half-5,411,half*2+10,11,6,'#f1d19c','#ac794e',2);
    ctx.restore();
  }
  function draw(){
    ctx.clearRect(0,0,W,H);drawBackground();
    for(const item of state.items) drawGuide(item);
    for(const item of state.items) drawItem(item);
    drawPlayer();
  }
  function frame(ts){
    const delta = state.lastTs === 0 ? 0 : Math.min(.045,(ts-state.lastTs)/1000);
    state.lastTs = ts;
    if(state.phase==='playing') update(delta);
    if(state.feedbackUntil && performance.now()>state.feedbackUntil){$('feedback').className='feedback';state.feedbackUntil=0;}
    draw();
    requestAnimationFrame(frame);
  }
  function setFromPointer(event){
    if(state.phase!=='playing') return;
    const rect=canvas.getBoundingClientRect();
    const nx=(event.clientX-rect.left)*W/rect.width;
    const bound=state.config.wide?101:75;
    state.playerX=clamp(nx,bound,W-bound);
  }
  canvas.addEventListener('pointerdown',e=>{if(state.phase==='playing'){state.pointerActive=true;canvas.setPointerCapture(e.pointerId);setFromPointer(e);e.preventDefault();}});
  canvas.addEventListener('pointermove',e=>{if(state.pointerActive)setFromPointer(e);});
  canvas.addEventListener('pointerup',()=>{state.pointerActive=false;});
  canvas.addEventListener('pointercancel',()=>{state.pointerActive=false;});
  const keyDirs={'ArrowLeft':'left','a':'left','A':'left','ArrowRight':'right','d':'right','D':'right'};
  window.addEventListener('keydown',e=>{
    const dir=keyDirs[e.key];
    if(dir && state.phase==='playing' && !e.altKey && !e.ctrlKey && !e.metaKey){state[dir]=true;e.preventDefault();}
    else if(e.key===' ' && !['SELECT','BUTTON','INPUT'].includes(document.activeElement?.tagName)){
      if(state.phase==='playing')setPaused(true);else if(state.phase==='paused')setPaused(false);e.preventDefault();
    }
  });
  window.addEventListener('keyup',e=>{const dir=keyDirs[e.key];if(dir)state[dir]=false;});
  window.addEventListener('blur',()=>{state.left=false;state.right=false;if(state.phase==='playing')setPaused(true);});
  function wireHold(id,dir){
    const el=$(id);const release=()=>{state[dir]=false;el.classList.remove('held');};
    el.addEventListener('pointerdown',e=>{if(state.phase!=='playing')return;state[dir]=true;el.classList.add('held');el.setPointerCapture(e.pointerId);e.preventDefault();});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,release);
  }
  wireHold('leftButton','left');wireHold('rightButton','right');
  document.querySelectorAll('.level-card').forEach(button=>button.addEventListener('click',()=>{
    state.level=Number(button.dataset.level);updatePreset();
    if(state.phase==='ready')state.config=null;
  }));
  $('overlayStart').addEventListener('click',()=>state.phase==='paused'?setPaused(false):startGame());
  $('startButton').addEventListener('click',startGame);
  $('pauseButton').addEventListener('click',()=>{if(state.phase==='playing')setPaused(true);else if(state.phase==='paused')setPaused(false);});
  $('restartButton').addEventListener('click',startGame);
  $('fullScreenButton').addEventListener('click',async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else if($('stageWrap').requestFullscreen)await $('stageWrap').requestFullscreen();}
    catch(_){feedback('瀏覽器不支援全螢幕','neutral');}
  });
  $('exportButton').addEventListener('click',exportCsv);
  $('resultExport').addEventListener('click',exportCsv);
  $('resultAgain').addEventListener('click',startGame);
  $('resultClose').addEventListener('click',()=>{ $('resultsDialog').close();state.phase='ready';state.config=null;state.elapsed=0;state.score=0;state.caught=0;state.missed=0;state.bombHits=0;state.bombsSpawned=0;state.items=[];$('pauseButton').disabled=true;showStatus('準備開始');syncReadyOverlay();updateHud(); });
  $('helpButton').addEventListener('click',()=>{if(state.phase==='playing')setPaused(true);$('helpDialog').showModal();});
  $('closeHelp').addEventListener('click',()=>$('helpDialog').close());
  $('helpDialog').addEventListener('click',e=>{if(e.target===$('helpDialog'))$('helpDialog').close();});
  $('resultsDialog').addEventListener('cancel',e=>{e.preventDefault();$('resultClose').click();});
  updatePreset();updateHud();draw();requestAnimationFrame(frame);
  // Expose a read-only diagnostic snapshot for classroom testing; no identifiable patient data is kept.
  Object.defineProperty(window,'lifeCatchDebug',{get:()=>Object.freeze({phase:state.phase,level:state.level,elapsed:state.elapsed,score:state.score,caught:state.caught,missed:state.missed,bombHits:state.bombHits,bombsSpawned:state.bombsSpawned,bombTimes:[...state.bombTimes],config:state.config?{...state.config}:null})});
})();
