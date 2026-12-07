/*
 * 水果視野掃描 — OT Rehab Play Lab
 * 無框架、無 CDN、無資料上傳的離線網頁遊戲。
 * 速度數值為一顆物件從下緣飛入至再度離開下緣的完整週期。
 */
(() => {
  'use strict';

  const LEVELS = Object.freeze({
    novice:   { name: '新手', seconds: 4.5, interval: 1600, radius: 49, doubleChance: 0.00, maxCount: 3 },
    basic:    { name: '基礎', seconds: 3.8, interval: 1380, radius: 46, doubleChance: 0.18, maxCount: 4 },
    beginner: { name: '初階', seconds: 3.3, interval: 1160, radius: 43, doubleChance: 0.28, maxCount: 5 },
    advanced: { name: '進階', seconds: 2.5, interval: 930,  radius: 39, doubleChance: 0.41, maxCount: 6 },
    expert:   { name: '高階', seconds: 2.0, interval: 740,  radius: 35, doubleChance: 0.52, maxCount: 7 }
  });

  const FRUITS = [
    { emoji: '🍎', color: '#e85458', name: '蘋果' },
    { emoji: '🍊', color: '#ffa337', name: '橘子' },
    { emoji: '🍉', color: '#ef6575', name: '西瓜' },
    { emoji: '🍋', color: '#e5c94d', name: '檸檬' },
    { emoji: '🍓', color: '#ed5773', name: '草莓' },
    { emoji: '🍐', color: '#9ccb63', name: '梨子' },
    { emoji: '🍑', color: '#f2a17c', name: '桃子' },
    { emoji: '🍇', color: '#ab83e4', name: '葡萄' }
  ];
  const FORBIDDEN = [
    { emoji: '🍌', color: '#efc85d', name: '禁切香蕉' },
    { emoji: '🍍', color: '#efc85d', name: '禁切鳳梨' }
  ];

  const $ = (id) => document.getElementById(id);
  const ui = {
    focus: $('focus'), difficulty: $('difficulty'), flightCaption: $('flightCaption'),
    duration: $('duration'), inputMode: $('inputMode'), cue: $('cue'),
    bombs: $('bombs'), forbidden: $('forbidden'), combo: $('combo'),
    sound: $('sound'), contrast: $('contrast'),
    gameBox: $('gameBox'), wrap: $('gameCanvasWrap'), canvas: $('gameCanvas'),
    overlay: $('overlay'), overlayKicker: $('overlayKicker'),
    overlaySymbol: $('overlaySymbol'), overlayTitle: $('overlayTitle'),
    overlayDescription: $('overlayDescription'), overlayAction: $('overlayAction'),
    resultSummary: $('resultSummary'), startBtn: $('startBtn'),
    pauseBtn: $('pauseBtn'), exportBtn: $('exportBtn'), fullscreen: $('fullscreen'),
    score: $('score'), timer: $('timer'), comboValue: $('comboValue'),
    hitCount: $('hitCount'), missCount: $('missCount'), accuracy: $('accuracy'),
    latency: $('latency'), bombCount: $('bombCount'), forbiddenCount: $('forbiddenCount'),
    bestCombo: $('bestCombo'), statusDot: $('statusDot'), statusText: $('statusText'),
    gameMessage: $('gameMessage')
  };
  const ctx = ui.canvas.getContext('2d', { alpha: true });
  if (!ctx) {
    ui.gameMessage.textContent = '瀏覽器不支援繪圖功能，請改用最新版 Chrome、Edge 或 Safari。';
    ui.overlayDescription.textContent = '目前瀏覽器無法啟動遊戲，建議更新或更換瀏覽器。';
    ui.overlayAction.disabled = true;
    ui.startBtn.disabled = true;
    return;
  }

  const ZONES = ['left', 'center', 'right'];
  const zoneName = { left: '左側', center: '中央', right: '右側' };
  const round = (value, digits = 1) => Number(value.toFixed(digits));
  const rand = (min, max) => min + Math.random() * (max - min);
  const choose = (items) => items[Math.floor(Math.random() * items.length)];
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

  const state = {
    phase: 'ready', width: 640, height: 480,
    objects: [], effects: [], floating: [], traces: [],
    pointerId: null, pointerDown: false, pointerPrev: null, strokeHits: 0,
    session: null, elapsedMs: 0, remainingMs: 60000, nextSpawnMs: 0,
    lastFrameTime: null, nextId: 0, alternateLeft: true,
    lastCueZone: 'left', lastHUDTime: -1000,
    soundContext: null
  };

  function getSettings() {
    const levelId = ui.difficulty.value;
    const level = LEVELS[levelId];
    const hazardsAllowed = ['beginner', 'advanced', 'expert'].includes(levelId);
    return {
      levelId, levelName: level.name, flightSeconds: level.seconds,
      focus: ui.focus.value, durationSeconds: Number(ui.duration.value),
      inputMode: ui.inputMode.value, cue: ui.cue.value,
      bombs: hazardsAllowed && ui.bombs.checked,
      forbidden: hazardsAllowed && ui.forbidden.checked,
      combo: ui.combo.checked, sound: ui.sound.checked,
      contrast: ui.contrast.checked
    };
  }

  function updateDifficultyControls() {
    const levelId = ui.difficulty.value;
    const allowed = ['beginner', 'advanced', 'expert'].includes(levelId);
    const wasAllowed = !ui.bombs.disabled;
    ui.bombs.disabled = !allowed;
    ui.forbidden.disabled = !allowed;
    if (!allowed) {
      ui.bombs.checked = false;
      ui.forbidden.checked = false;
    } else if (!wasAllowed) {
      ui.bombs.checked = true;
      ui.forbidden.checked = true;
    }
    ui.flightCaption.textContent = `每顆物件從飛入到飛出的完整時間：${LEVELS[levelId].seconds.toFixed(1)} 秒。${allowed ? '可開啟炸彈與禁切水果。' : '此級不會出現炸彈或禁切水果。'}`;
    if (state.phase === 'ready' || state.phase === 'finished') {
      ui.timer.textContent = ui.duration.value;
    }
  }

  function newStats() {
    return {
      startedAt: new Date(), endedAt: null, settings: getSettings(),
      score: 0, hits: 0, misses: 0, bombHits: 0, forbiddenHits: 0,
      combo: 0, bestCombo: 0, lastHitAtMs: -Infinity,
      hitLatencyMs: 0, unresolvedAtEnd: 0,
      regions: {
        left: { hits: 0, misses: 0 },
        center: { hits: 0, misses: 0 },
        right: { hits: 0, misses: 0 }
      },
      events: []
    };
  }

  function resize() {
    const box = ui.canvas.getBoundingClientRect();
    const w = Math.max(240, box.width || 640);
    const h = Math.max(280, box.height || 480);
    const dpi = Math.min(2, window.devicePixelRatio || 1);
    state.width = w;
    state.height = h;
    ui.canvas.width = Math.round(w * dpi);
    ui.canvas.height = Math.round(h * dpi);
    ctx.setTransform(dpi, 0, 0, dpi, 0, 0);
  }

  function zoneFromFocus(kind) {
    const focus = state.session.settings.focus;
    if (focus === 'alternate' && kind === 'fruit') {
      const next = state.alternateLeft ? 'left' : 'right';
      state.alternateLeft = !state.alternateLeft;
      return next;
    }
    const r = Math.random();
    if (focus === 'left') return r < .70 ? 'left' : r < .90 ? 'right' : 'center';
    if (focus === 'right') return r < .70 ? 'right' : r < .90 ? 'left' : 'center';
    return r < .45 ? 'left' : r < .90 ? 'right' : 'center';
  }

  function newXForZone(zone, radius) {
    const w = state.width;
    const ranges = {
      left: [Math.max(radius + 8, w * .115), w * .415],
      center: [w * .46, w * .54],
      right: [w * .585, Math.min(w - radius - 8, w * .885)]
    };
    const [low, high] = ranges[zone];
    return rand(Math.min(low, high), Math.max(low, high));
  }

  function createObject(kind) {
    const level = LEVELS[state.session.settings.levelId];
    const radius = clamp(level.radius * Math.min(1, state.width / 520), 28, level.radius);
    const zone = zoneFromFocus(kind);
    let x = newXForZone(zone, radius);
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidate = newXForZone(zone, radius);
      if (state.objects.every((obj) => obj.ageMs > 550 || Math.abs(obj.x0 - candidate) > radius * 2.15)) {
        x = candidate;
        break;
      }
    }
    const item = kind === 'fruit' ? choose(FRUITS)
      : kind === 'forbidden' ? choose(FORBIDDEN)
      : { emoji: '💣', color: '#ff8d81', name: '炸彈' };
    const obj = {
      id: ++state.nextId, kind, item, zone, x0: x, ageMs: 0,
      lifeMs: level.seconds * 1000, radius,
      apexRatio: rand(.16, .29),
      drift: rand(-.018, .018) * state.width,
      createdAtMs: state.elapsedMs, rotation: rand(-.14, .14)
    };
    state.objects.push(obj);
    if (kind === 'fruit') state.lastCueZone = zone;
  }

  function spawnWave() {
    const settings = state.session.settings;
    const level = LEVELS[settings.levelId];
    const activeCount = state.objects.length;
    if (activeCount >= level.maxCount) return;
    const two = Math.random() < level.doubleChance;
    const count = Math.min(level.maxCount - activeCount, two ? 2 : 1);
    for (let i = 0; i < count; i++) {
      let kind = 'fruit';
      if (['beginner', 'advanced', 'expert'].includes(settings.levelId)) {
        const roll = Math.random();
        if (settings.bombs && roll < .10) kind = 'bomb';
        else if (settings.forbidden && roll < (settings.bombs ? .21 : .11)) kind = 'forbidden';
      }
      createObject(kind);
    }
  }

  function positionOf(obj) {
    const p = clamp(obj.ageMs / obj.lifeMs, 0, 1);
    const x = clamp(obj.x0 + Math.sin(Math.PI * p) * obj.drift,
      obj.radius + 4, state.width - obj.radius - 4);
    const low = state.height + obj.radius;
    const apex = Math.max(obj.radius + 9, state.height * obj.apexRatio);
    const y = low - 4 * (low - apex) * p * (1 - p);
    return { x, y, p };
  }

  function addEvent(obj, outcome, elapsed, points = 0) {
    state.session.events.push({
      id: obj.id, kind: obj.kind, label: obj.item.name, zone: obj.zone,
      outcome, appearedMs: round(obj.createdAtMs, 0),
      completedMs: round(state.elapsedMs, 0),
      ageMs: elapsed == null ? '' : round(elapsed, 0),
      points
    });
  }

  function addEffect(x, y, color, label) {
    state.floating.push({ x, y, age: 0, label, color });
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI * 2 * i / 10 + rand(-.23, .23);
      const speed = rand(55, 145);
      state.effects.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        size: rand(3, 7), color, age: 0, lifespan: rand(.28, .48)
      });
    }
  }

  function playTone(type) {
    if (!state.session?.settings.sound) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!state.soundContext) state.soundContext = new AudioContextClass();
      if (state.soundContext.state === 'suspended') state.soundContext.resume();
      const oscillator = state.soundContext.createOscillator();
      const volume = state.soundContext.createGain();
      const now = state.soundContext.currentTime;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(type === 'fruit' ? 650 : 220, now);
      oscillator.frequency.exponentialRampToValueAtTime(type === 'fruit' ? 850 : 165, now + .095);
      volume.gain.setValueAtTime(.001, now);
      volume.gain.exponentialRampToValueAtTime(.045, now + .012);
      volume.gain.exponentialRampToValueAtTime(.001, now + .11);
      oscillator.connect(volume).connect(state.soundContext.destination);
      oscillator.start(now);
      oscillator.stop(now + .12);
    } catch (_) {
      // 音效失敗不影響遊戲。
    }
  }

  function cutObject(obj) {
    if (obj.cut || state.phase !== 'playing') return;
    obj.cut = true;
    const stats = state.session;
    const pos = positionOf(obj);
    if (obj.kind === 'fruit') {
      stats.hits++;
      stats.regions[obj.zone].hits++;
      stats.hitLatencyMs += obj.ageMs;
      if (stats.settings.combo) {
        stats.combo = state.elapsedMs - stats.lastHitAtMs <= 900 ? stats.combo + 1 : 1;
        stats.bestCombo = Math.max(stats.bestCombo, stats.combo);
      } else stats.combo = 0;
      stats.lastHitAtMs = state.elapsedMs;
      let points = 10;
      if (stats.settings.combo && stats.combo >= 2) {
        points += Math.min(20, (stats.combo - 1) * 5);
      }
      stats.score += points;
      state.strokeHits++;
      addEvent(obj, '切中', obj.ageMs, points);
      addEffect(pos.x, pos.y, obj.item.color, `+${points}${stats.combo >= 2 ? ` COMBO ×${stats.combo}` : ''}`);
      ui.gameMessage.textContent = stats.combo >= 2 ? `連擊 ×${stats.combo}！繼續搜尋下一顆水果。` : '切中了！試著再往另一側找看看。';
      playTone('fruit');
    } else {
      const penalty = 10;
      stats.score -= penalty;
      stats.combo = 0;
      if (obj.kind === 'bomb') stats.bombHits++;
      else stats.forbiddenHits++;
      addEvent(obj, '誤切', obj.ageMs, -penalty);
      addEffect(pos.x, pos.y, '#ff968a', '避開障礙 −10');
      ui.gameMessage.textContent = obj.kind === 'bomb' ? '誤切炸彈 −10 分；下次看到炸彈要避開。' : '誤切禁切水果 −10 分；留意「禁切」標示。';
      playTone('hazard');
    }
    refreshStats();
  }

  function registerMiss(obj) {
    if (obj.kind === 'fruit') {
      state.session.misses++;
      state.session.regions[obj.zone].misses++;
      addEvent(obj, '未切中', null, 0);
    } else addEvent(obj, '安全避開', null, 0);
  }

  function startRound() {
    state.session = newStats();
    state.phase = 'playing';
    state.objects = [];
    state.effects = [];
    state.floating = [];
    state.traces = [];
    state.pointerId = null;
    state.pointerDown = false;
    state.pointerPrev = null;
    state.strokeHits = 0;
    state.elapsedMs = 0;
    state.remainingMs = state.session.settings.durationSeconds * 1000;
    state.nextSpawnMs = 220;
    state.lastFrameTime = null;
    state.alternateLeft = true;
    state.nextId = 0;
    state.lastCueZone = 'left';
    state.lastHUDTime = -1000;
    ui.overlay.hidden = true;
    ui.resultSummary.hidden = true;
    ui.exportBtn.disabled = true;
    ui.pauseBtn.disabled = false;
    ui.pauseBtn.textContent = 'Ⅱ 暫停';
    ui.startBtn.textContent = '↻ 重新開始';
    ui.gameMessage.textContent = '回合已開始！水果從下方飛出，請滑動或點擊；初階以上留意障礙物。';
    ui.statusText.textContent = '訓練進行中';
    ui.statusDot.classList.add('active');
    refreshStats();
  }

  function finishRound() {
    if (state.phase !== 'playing') return;
    const stats = state.session;
    stats.unresolvedAtEnd = state.objects.filter((o) => o.kind === 'fruit' && !o.cut).length;
    stats.endedAt = new Date();
    state.objects = [];
    state.phase = 'finished';
    state.remainingMs = 0;
    ui.pauseBtn.disabled = true;
    ui.pauseBtn.textContent = 'Ⅱ 暫停';
    ui.exportBtn.disabled = false;
    ui.statusText.textContent = '回合已完成';
    ui.statusDot.classList.remove('active');
    ui.gameMessage.textContent = '回合完成！右側可檢視左右分區表現，並匯出匿名 CSV。';
    refreshStats();
    const total = stats.hits + stats.misses;
    const accuracy = total ? `${Math.round(stats.hits / total * 100)}%` : '—';
    const sideText = ['left', 'right'].map((z) => {
      const s = stats.regions[z];
      const n = s.hits + s.misses;
      return `${zoneName[z]} ${n ? `${Math.round(100 * s.hits / n)}%` : '—'}`;
    }).join(' · ');
    ui.overlayKicker.textContent = 'SESSION COMPLETE';
    ui.overlaySymbol.textContent = '🏆';
    ui.overlayTitle.textContent = '完成這一回合！';
    ui.overlayDescription.textContent = `普通水果命中率 ${accuracy}（${stats.hits} 切中／${stats.misses} 未切中）。${sideText}。`;
    ui.resultSummary.hidden = false;
    ui.resultSummary.innerHTML = `<span>得分 <strong>${stats.score}</strong></span><span>最高連擊 <strong>${stats.bestCombo}</strong></span>`;
    ui.overlayAction.textContent = '再玩一局 →';
    ui.overlay.hidden = false;
  }

  function togglePause() {
    if (state.phase === 'playing') {
      state.phase = 'paused';
      state.pointerDown = false;
      state.pointerPrev = null;
      state.pointerId = null;
      ui.overlayKicker.textContent = 'PAUSED';
      ui.overlaySymbol.textContent = '⏸️';
      ui.overlayTitle.textContent = '目前已暫停';
      ui.overlayDescription.textContent = '可休息、調整姿勢，再繼續本回合。更換難度需重新開始。';
      ui.overlayAction.textContent = '▶ 繼續回合';
      ui.resultSummary.hidden = true;
      ui.overlay.hidden = false;
      ui.pauseBtn.textContent = '▶ 繼續';
      ui.statusText.textContent = '暫停中';
      ui.statusDot.classList.remove('active');
    } else if (state.phase === 'paused') {
      state.phase = 'playing';
      state.lastFrameTime = null;
      ui.overlay.hidden = true;
      ui.pauseBtn.textContent = 'Ⅱ 暫停';
      ui.statusText.textContent = '訓練進行中';
      ui.statusDot.classList.add('active');
    }
  }

  function refreshStats() {
    const stats = state.session;
    ui.timer.textContent = Math.max(0, Math.ceil(state.remainingMs / 1000));
    if (!stats) return;
    ui.score.textContent = stats.score;
    ui.comboValue.textContent = stats.combo;
    ui.hitCount.textContent = stats.hits;
    ui.missCount.textContent = stats.misses;
    ui.bombCount.textContent = stats.bombHits;
    ui.forbiddenCount.textContent = stats.forbiddenHits;
    ui.bestCombo.textContent = stats.bestCombo;
    const total = stats.hits + stats.misses;
    ui.accuracy.textContent = total ? `${Math.round(stats.hits / total * 100)}%` : '—';
    ui.latency.textContent = stats.hits ? `${(stats.hitLatencyMs / stats.hits / 1000).toFixed(2)} 秒` : '—';
    for (const zone of ZONES) {
      const result = stats.regions[zone];
      const completed = result.hits + result.misses;
      const rate = completed ? Math.round(result.hits / completed * 100) : null;
      $(`${zone}Ratio`).textContent = rate == null ? '—' : `${rate}%`;
      $(`${zone}Detail`).textContent = `${result.hits} / ${completed} 顆`;
      $(`${zone}Progress`).style.width = `${rate || 0}%`;
    }
  }

  function circleSegmentDistanceSq(x, y, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSq = dx * dx + dy * dy;
    const t = lengthSq > 0 ? clamp(((x - ax) * dx + (y - ay) * dy) / lengthSq, 0, 1) : 0;
    const px = ax + t * dx;
    const py = ay + t * dy;
    return (px - x) ** 2 + (py - y) ** 2;
  }

  function scanSegment(ax, ay, bx, by, tapOnly = false) {
    if (state.phase !== 'playing') return;
    const candidates = state.objects.filter((obj) => {
      if (obj.cut) return false;
      const p = positionOf(obj);
      return circleSegmentDistanceSq(p.x, p.y, ax, ay, bx, by) <= (obj.radius * .89) ** 2;
    });
    if (tapOnly) {
      const first = candidates.sort((a, b) => {
        const pa = positionOf(a), pb = positionOf(b);
        return ((pa.x - ax) ** 2 + (pa.y - ay) ** 2) - ((pb.x - ax) ** 2 + (pb.y - ay) ** 2);
      })[0];
      if (first) cutObject(first);
    } else candidates.forEach(cutObject);
    state.objects = state.objects.filter((obj) => !obj.cut);
  }

  function localPoint(event) {
    const rect = ui.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function onPointerDown(event) {
    if (state.phase !== 'playing' || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    const p = localPoint(event);
    state.strokeHits = 0;
    if (state.session.settings.inputMode === 'tap') {
      scanSegment(p.x, p.y, p.x, p.y, true);
      return;
    }
    state.pointerDown = true;
    state.pointerId = event.pointerId;
    state.pointerPrev = p;
    state.traces = [{ x: p.x, y: p.y, age: 0 }];
    try { ui.canvas.setPointerCapture(event.pointerId); } catch (_) {}
    scanSegment(p.x, p.y, p.x, p.y);
  }

  function onPointerMove(event) {
    if (state.phase !== 'playing' || !state.pointerDown || state.pointerId !== event.pointerId) return;
    event.preventDefault();
    const p = localPoint(event);
    if (state.pointerPrev) scanSegment(state.pointerPrev.x, state.pointerPrev.y, p.x, p.y);
    state.pointerPrev = p;
    state.traces.push({ x: p.x, y: p.y, age: 0 });
    if (state.traces.length > 15) state.traces.shift();
  }

  function onPointerUp(event) {
    if (!state.pointerDown || state.pointerId !== event.pointerId) return;
    if (state.phase === 'playing') {
      const p = localPoint(event);
      if (state.pointerPrev) scanSegment(state.pointerPrev.x, state.pointerPrev.y, p.x, p.y);
    }
    state.pointerDown = false;
    state.pointerPrev = null;
    state.pointerId = null;
  }

  function tick(dt) {
    if (state.phase === 'playing') {
      state.elapsedMs += dt;
      state.remainingMs -= dt;
      if (state.remainingMs <= 0) {
        finishRound();
        return;
      }
      state.nextSpawnMs -= dt;
      const level = LEVELS[state.session.settings.levelId];
      if (state.nextSpawnMs <= 0) {
        spawnWave();
        state.nextSpawnMs = level.interval * rand(.88, 1.12);
      }
      for (const obj of state.objects) obj.ageMs += dt;
      const expired = state.objects.filter((obj) => obj.ageMs >= obj.lifeMs);
      for (const obj of expired) registerMiss(obj);
      state.objects = state.objects.filter((obj) => obj.ageMs < obj.lifeMs);
      if (state.session.settings.combo && state.elapsedMs - state.session.lastHitAtMs > 900) {
        state.session.combo = 0;
      }
      if (state.elapsedMs - state.lastHUDTime > 130 || expired.length) {
        refreshStats();
        state.lastHUDTime = state.elapsedMs;
      }
    }
    const ds = dt / 1000;
    for (const fx of state.effects) {
      fx.age += ds;
      fx.x += fx.vx * ds;
      fx.y += fx.vy * ds;
      fx.vy += 80 * ds;
    }
    state.effects = state.effects.filter((fx) => fx.age < fx.lifespan);
    for (const f of state.floating) { f.age += ds; f.y -= 24 * ds; }
    state.floating = state.floating.filter((f) => f.age < .7);
    for (const trace of state.traces) trace.age += ds;
    state.traces = state.traces.filter((trace) => trace.age < .22);
  }

  function roundedRect(x, y, w, h, radius) {
    ctx.beginPath();
    const r = Math.max(0, Math.min(radius, w / 2, h / 2));
    // roundRect may be absent on older browsers. Draw a compatible path.
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawCues() {
    if (state.phase !== 'playing' && state.phase !== 'paused') return;
    const settings = state.session?.settings;
    if (!settings || settings.cue === 'none') return;
    let side = settings.focus;
    if (side === 'all' || side === 'alternate') {
      const onScreen = state.objects.find((o) => o.kind === 'fruit' && o.ageMs < o.lifeMs);
      side = onScreen?.zone || state.lastCueZone;
    }
    if (side !== 'left' && side !== 'right') return;
    const left = side === 'left';
    const w = state.width, h = state.height;
    ctx.save();
    const x = left ? 8 : w - 8;
    ctx.strokeStyle = 'rgba(251, 217, 100, .95)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, h * .15);
    ctx.lineTo(x, h * .84);
    ctx.stroke();
    if (settings.cue === 'arrow') {
      const text = left ? '← 找左側' : '找右側 →';
      ctx.textAlign = left ? 'left' : 'right';
      ctx.font = 'bold 19px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.fillStyle = '#ffe498';
      ctx.fillText(text, left ? 21 : w - 21, h * .15);
    }
    ctx.restore();
  }

  function drawObject(obj) {
    const { x, y, p } = positionOf(obj);
    const r = obj.radius;
    if (p <= 0 || p >= 1 || y - r > state.height) return;
    const dangerous = obj.kind !== 'fruit';
    const highContrast = state.session?.settings.contrast !== false;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(obj.rotation * Math.sin(Math.PI * p));
    ctx.shadowColor = dangerous ? 'rgba(255, 109, 109, .42)' : 'rgba(0, 0, 0, .3)';
    ctx.shadowBlur = 17;
    ctx.shadowOffsetY = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = dangerous ? '#2c2535' : '#f8fbff';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    if (highContrast) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = dangerous ? '#ff7d81' : '#c3f7db';
      ctx.stroke();
    } else {
      ctx.lineWidth = 2;
      ctx.strokeStyle = dangerous ? '#ff8c84' : '#a9c9c7';
      ctx.stroke();
    }
    ctx.font = `${Math.round(r * 1.16)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(obj.item.emoji, 0, dangerous ? -r * .14 : 2);
    if (dangerous) {
      ctx.font = `800 ${Math.max(10, Math.round(r * .31))}px "Noto Sans TC", "Microsoft JhengHei", sans-serif`;
      ctx.fillStyle = '#fff';
      roundedRect(-r * .77, r * .43, r * 1.54, r * .47, r * .12);
      ctx.fillStyle = '#df555e';
      ctx.fill();
      ctx.fillStyle = 'white';
      ctx.fillText(obj.kind === 'bomb' ? '避開' : '禁切', 0, r * .69);
    }
    ctx.restore();
  }

  function render() {
    const w = state.width, h = state.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    // 固定、低干擾背景：不以移動裝飾分散半側忽略個案的注意力。
    ctx.strokeStyle = 'rgba(172, 225, 210, .07)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const y = h * i / 4;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    const floor = ctx.createLinearGradient(0, h * .88, 0, h);
    floor.addColorStop(0, 'rgba(18, 74, 78, 0)');
    floor.addColorStop(1, 'rgba(37, 103, 100, .20)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * .82, w, h * .18);
    ctx.restore();

    drawCues();
    for (const obj of state.objects) drawObject(obj);
    for (const fx of state.effects) {
      const alpha = Math.max(0, 1 - fx.age / fx.lifespan);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.size * alpha, 0, Math.PI * 2);
      ctx.fillStyle = fx.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const floating of state.floating) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - floating.age / .7);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fffde5';
      ctx.shadowColor = floating.color;
      ctx.shadowBlur = 9;
      ctx.font = `bold ${state.width < 430 ? 15 : 20}px "Noto Sans TC", "Microsoft JhengHei", sans-serif`;
      ctx.fillText(floating.label, clamp(floating.x, 88, w - 88), floating.y - 24);
      ctx.restore();
    }
    if (state.traces.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(242, 248, 165, .65)';
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#f2f6ad';
      ctx.beginPath();
      state.traces.forEach((pt, index) => index === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
      ctx.stroke();
      ctx.restore();
    }
  }

  function animate(timestamp) {
    try {
      const prev = state.lastFrameTime;
      state.lastFrameTime = timestamp;
      const dt = prev == null ? 0 : Math.min(55, Math.max(0, timestamp - prev));
      tick(dt);
      render();
      requestAnimationFrame(animate);
    } catch (error) {
      if (window.__FRUIT_REPORT_ERROR) window.__FRUIT_REPORT_ERROR(error);
      else ui.gameMessage.textContent = '遊戲暫停：發生執行錯誤，請重新整理。';
    }
  }

  function csvEscape(value) {
    const s = String(value == null ? '' : value);
    return `"${s.replace(/"/g, '""')}"`;
  }
  function exportCSV() {
    const stats = state.session;
    if (!stats || state.phase !== 'finished') return;
    const s = stats.settings;
    const basic = [
      ['活動', '水果視野掃描'],
      ['開始時間（裝置本地）', stats.startedAt.toLocaleString('zh-TW')],
      ['結束時間（裝置本地）', stats.endedAt?.toLocaleString('zh-TW') || ''],
      ['難度', s.levelName], ['單顆飛行秒數', s.flightSeconds],
      ['回合設定秒數', s.durationSeconds],
      ['刺激區域', { all: '全畫面', left: '偏左70%', right: '偏右70%', alternate: '左右交替' }[s.focus]],
      ['操作', s.inputMode === 'swipe' ? '滑動' : '點擊'],
      ['視覺提示', s.cue], ['炸彈啟用', s.bombs ? '是' : '否'],
      ['禁切水果啟用', s.forbidden ? '是' : '否'],
      ['連擊啟用', s.combo ? '是' : '否'],
      ['得分', stats.score], ['切中普通水果', stats.hits], ['未切中普通水果', stats.misses],
      ['回合結束仍在畫面的普通水果（不計分母）', stats.unresolvedAtEnd],
      ['誤切炸彈', stats.bombHits], ['誤切禁切水果', stats.forbiddenHits],
      ['最高連擊', stats.bestCombo],
      ['普通水果整體命中率', (stats.hits + stats.misses) ? `${round(stats.hits * 100 / (stats.hits + stats.misses))}%` : ''],
      ['平均出現至切中（秒）', stats.hits ? round(stats.hitLatencyMs / stats.hits / 1000, 2) : '']
    ];
    for (const zone of ZONES) {
      const zoneStats = stats.regions[zone];
      const completed = zoneStats.hits + zoneStats.misses;
      basic.push([`${zoneName[zone]}已切中`, zoneStats.hits]);
      basic.push([`${zoneName[zone]}已結算`, completed]);
      basic.push([`${zoneName[zone]}命中率`, completed ? `${round(zoneStats.hits * 100 / completed)}%` : '']);
    }
    const lines = basic.map((row) => row.map(csvEscape).join(','));
    lines.push('');
    lines.push(['事件編號', '物件種類', '物件名稱', '起始區域', '結果', '生成時點ms', '結束時點ms', '切中耗時ms', '得分變化'].map(csvEscape).join(','));
    stats.events.forEach((e) => lines.push([
      e.id, e.kind, e.label, zoneName[e.zone], e.outcome,
      e.appearedMs, e.completedMs, e.ageMs, e.points
    ].map(csvEscape).join(',')));
    lines.push('');
    lines.push(['註', '遊戲數據受運動控制、注意力、視覺狀態及刺激難度影響，非診斷與療效證明。'].map(csvEscape).join(','));
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `水果視野掃描_匿名結果_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  }

  ui.difficulty.addEventListener('change', updateDifficultyControls);
  ui.duration.addEventListener('change', () => {
    if (state.phase === 'ready' || state.phase === 'finished') {
      state.remainingMs = Number(ui.duration.value) * 1000;
      ui.timer.textContent = ui.duration.value;
    }
  });
  ui.startBtn.addEventListener('click', startRound);
  ui.pauseBtn.addEventListener('click', togglePause);
  ui.overlayAction.addEventListener('click', () => {
    if (state.phase === 'paused') togglePause();
    else startRound();
  });
  ui.exportBtn.addEventListener('click', exportCSV);
  ui.fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (ui.gameBox.requestFullscreen) await ui.gameBox.requestFullscreen();
      else ui.gameMessage.textContent = '此瀏覽器不支援全螢幕，仍可直接在畫面上操作。';
      resize();
    } catch (_) {
      ui.gameMessage.textContent = '全螢幕切換未成功；請繼續使用一般視窗。';
    }
  });
  ui.canvas.addEventListener('pointerdown', onPointerDown);
  ui.canvas.addEventListener('pointermove', onPointerMove);
  ui.canvas.addEventListener('pointerup', onPointerUp);
  ui.canvas.addEventListener('pointercancel', onPointerUp);
  ui.canvas.addEventListener('lostpointercapture', () => {
    state.pointerDown = false;
    state.pointerId = null;
    state.pointerPrev = null;
  });
  document.addEventListener('keydown', (event) => {
    if (event.code !== 'Space' || event.repeat) return;
    const tag = document.activeElement?.tagName;
    if (['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(tag)) return;
    if (state.phase === 'playing' || state.phase === 'paused') {
      event.preventDefault();
      togglePause();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.phase === 'playing') togglePause();
  });
  window.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', resize);
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(ui.wrap);

  updateDifficultyControls();
  state.remainingMs = Number(ui.duration.value) * 1000;
  resize();
  refreshStats();
  ui.gameMessage.textContent = '程式已就緒（v4）。可按「開始遊戲」，水果會從下方飛出。';
  window.__FRUIT_READY = true;
  document.documentElement.setAttribute('data-fruit-ready', 'v4');
  requestAnimationFrame(animate);
})();
