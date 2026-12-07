(() => {
  "use strict";

  // All assets are original, local SVG drawings. No remote libraries, storage or network calls.
  const ICONS = {
    pumpkin: { name: "南瓜", art: `
      <path d="M47 29Q46 15 56 12" fill="none" stroke="#657b50" stroke-width="7" stroke-linecap="round"/>
      <path d="M48 25q-18-13-29-2 14 10 29 2" fill="#92a773" stroke="#5b7957" stroke-width="2"/>
      <path d="M50 29C26 16 12 38 16 61c2 20 17 30 34 28 17 3 33-8 35-28 4-22-12-46-35-32Z" fill="#f4a45e" stroke="#66475c" stroke-width="3.5"/>
      <path d="M46 29C29 28 27 83 46 89M54 29c18 2 20 54 1 60" stroke="#d27b4b" stroke-width="3" fill="none"/>
      <path d="M33 49l-7 11h15zM67 49l-7 11h15z" fill="#56445a"/>
      <path d="M40 70q10 10 20 0" fill="none" stroke="#56445a" stroke-width="4" stroke-linecap="round"/>` },
    ghost: { name: "幽靈", art: `
      <path d="M24 79V45C24 26 35 14 51 14c17 0 28 12 28 31v34l-13-8-12 10-12-10-18 8Z" fill="#fffef8" stroke="#655b7a" stroke-width="3.5" stroke-linejoin="round"/>
      <ellipse cx="41" cy="48" rx="4.5" ry="6" fill="#584864"/><ellipse cx="62" cy="48" rx="4.5" ry="6" fill="#584864"/>
      <circle cx="32" cy="60" r="5.5" fill="#e8b3b3" opacity=".78"/><circle cx="70" cy="60" r="5.5" fill="#e8b3b3" opacity=".78"/>
      <path d="M47 61q4 5 9 0" stroke="#584864" stroke-width="2.7" stroke-linecap="round" fill="none"/>` },
    bat: { name: "蝙蝠", art: `
      <path d="M47 44 32 25 8 29c9 7 7 18 11 24 6-7 11 0 13 8l15-5M53 44 68 25l24 4c-9 7-7 18-11 24-6-7-11 0-13 8L53 56" fill="#85709f" stroke="#56476d" stroke-width="3" stroke-linejoin="round"/>
      <path d="M39 41 36 25l13 10 13-10-2 17" fill="#6e5d8b" stroke="#56476d" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="50" cy="56" rx="18" ry="23" fill="#6e5d8b" stroke="#56476d" stroke-width="3"/>
      <circle cx="43" cy="53" r="3.4" fill="#fff"/><circle cx="57" cy="53" r="3.4" fill="#fff"/><circle cx="44" cy="53" r="1.8" fill="#40344e"/><circle cx="58" cy="53" r="1.8" fill="#40344e"/>
      <path d="M47 62q3 3 6 0" stroke="#fff" stroke-width="2" fill="none"/>` },
    witchhat: { name: "巫師帽", art: `
      <path d="M49 9 26 69q19 13 51 0L57 9Z" fill="#79639b" stroke="#58476d" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M34 48Q51 57 69 48l8 21Q50 83 26 69Z" fill="#6c558f"/>
      <path d="M29 64q20 9 44 0l4 10q-25 13-51-1Z" fill="#f3b761" stroke="#685075" stroke-width="2"/>
      <rect x="44" y="62" width="17" height="14" rx="2" fill="#fff1b3" stroke="#665274" stroke-width="2"/>
      <rect x="49" y="66" width="7" height="6" rx="1" fill="#79639b"/>
      <ellipse cx="50" cy="80" rx="42" ry="9" fill="#826c9b" stroke="#58476d" stroke-width="3"/>` },
    spider: { name: "蜘蛛", art: `
      <g stroke="#6c5a7f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M39 45 24 31 13 35M37 53 21 47 8 56M38 62 22 67 17 82M44 70 35 82 36 91"/>
      <path d="M61 45 76 31 87 35M63 53 79 47 92 56M62 62 78 67 83 82M56 70 65 82 64 91"/>
      </g><circle cx="50" cy="56" r="22" fill="#9680ab" stroke="#604f78" stroke-width="3.5"/>
      <circle cx="41" cy="50" r="7" fill="#fff"/><circle cx="59" cy="50" r="7" fill="#fff"/>
      <circle cx="42" cy="51" r="3" fill="#4d3d61"/><circle cx="58" cy="51" r="3" fill="#4d3d61"/>
      <path d="M46 64q4 4 8 0" stroke="#604f78" stroke-width="2.5" stroke-linecap="round" fill="none"/>` },
    mummy: { name: "木乃伊", art: `
      <path d="M30 81c-7-11-6-34-3-47 3-15 14-21 24-21s22 7 24 23c3 16 4 36-4 45-10 12-29 11-41 0Z" fill="#e9dfcf" stroke="#857781" stroke-width="3.5"/>
      <path d="M31 31 65 17M27 44l45-19M26 56l51-15M29 69l46-15M31 82l43-14M43 88l29-10" stroke="#fefaf0" stroke-width="10" fill="none"/>
      <path d="M31 31 65 17M27 44l45-19M26 56l51-15M29 69l46-15M31 82l43-14M43 88l29-10" stroke="#ad9a93" stroke-width="1.8" fill="none"/>
      <ellipse cx="43" cy="46" rx="6" ry="7" fill="#fff"/><ellipse cx="59" cy="43" rx="6" ry="7" fill="#fff"/>
      <circle cx="44" cy="47" r="2.9" fill="#5a4d64"/><circle cx="59" cy="44" r="2.9" fill="#5a4d64"/>` },
    candy: { name: "糖果", art: `
      <path d="M19 51 7 35l20-7 13 15M81 51l12 16-20 7-13-15" fill="#f1b478" stroke="#9f6c84" stroke-width="3" stroke-linejoin="round"/>
      <rect x="26" y="33" width="49" height="36" rx="13" fill="#b288c3" stroke="#755b92" stroke-width="3.5" transform="rotate(-15 50 50)"/>
      <path d="M43 31 58 70M55 28 70 65" stroke="#f8e9b5" stroke-width="8" transform="rotate(-15 50 50)"/>
      <path d="M29 42 20 53M71 50l11-9" stroke="#9f6c84" stroke-width="2.5" stroke-linecap="round"/>` },
    cat: { name: "黑貓", art: `
      <path d="M24 57C14 40 12 23 20 16c-1 19 11 22 14 29" stroke="#5d506d" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M28 31 27 12 43 23q10-3 15 0L74 12l-1 22q8 12 5 29-4 24-27 24-27 0-29-27-1-17 6-29Z" fill="#665777" stroke="#4e445c" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M33 21l6 9-9 6ZM68 21l-6 9 9 6Z" fill="#d8a6b8"/>
      <ellipse cx="40" cy="52" rx="6" ry="7" fill="#f2d982"/><ellipse cx="62" cy="52" rx="6" ry="7" fill="#f2d982"/>
      <ellipse cx="41" cy="52" rx="2" ry="5" fill="#3d344a"/><ellipse cx="61" cy="52" rx="2" ry="5" fill="#3d344a"/>
      <path d="M48 64q3-3 6 0l-3 4ZM51 68v5m0 0q-6 5-10-1m10 1q6 5 10-1" fill="none" stroke="#e7c2c9" stroke-width="2.5" stroke-linecap="round"/>` }
  };

  const LEVELS = {
    quantity: [
      { kinds: [1, 2], count: [6, 7, 8], description: "找 1–2 種目標圖案，共找 6–8 個。" },
      { kinds: [2, 3], count: [8], description: "找 2–3 種目標圖案，共找 8 個。" },
      { kinds: [2, 3], count: [10], description: "找 2–3 種目標圖案，共找 10 個。" }
    ],
    variety: [
      { kinds: [1, 1], count: [6, 7, 8], description: "只找 1 種目標圖案，共找 6–8 個。" },
      { kinds: [2, 3], count: [8], description: "找 2–3 種目標圖案，共找 8 個。" },
      { kinds: [4, 5], count: [10], description: "找 4–5 種目標圖案，共找 10 個。" }
    ]
  };

  const NOISE_SIZES = { low: [12, 18, 24], normal: [16, 24, 30] };
  const LEVEL_NAMES = ["初階", "中階", "進階"];
  const el = id => document.getElementById(id);
  const config = { mode: "quantity", level: 1, count: 6, noise: "low" };
  let game = null;
  let hintTimer = null;
  let feedbackTimer = null;

  function iconSVG(key, extraClass = "") {
    return `<svg class="item-icon ${extraClass}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="${ICONS[key].name}" focusable="false">${ICONS[key].art}</svg>`;
  }

  function shuffle(values) {
    const a = [...values];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function clearTimers() {
    window.clearTimeout(hintTimer);
    window.clearTimeout(feedbackTimer);
    hintTimer = null;
    feedbackTimer = null;
  }

  function selectOption(selector, attribute, value) {
    document.querySelectorAll(selector).forEach(button => {
      const selected = button.dataset[attribute] === String(value);
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function renderCountControls() {
    const spec = LEVELS[config.mode][config.level - 1];
    if (!spec.count.includes(config.count)) config.count = spec.count[0];
    el("count-options").innerHTML = spec.count.map(num => `<button type="button" class="count-button ${num === config.count ? "selected" : ""}" data-count="${num}" aria-pressed="${num === config.count}">${num} <span class="count-unit">個</span></button>`).join("");
    el("level-explanation").textContent = spec.description + " 每回合會隨機選擇符合範圍的目標種類。";
  }

  function updateSettings() {
    selectOption("[data-mode]", "mode", config.mode);
    selectOption("[data-level]", "level", config.level);
    selectOption("[data-noise]", "noise", config.noise);
    renderCountControls();
  }

  function setFeedback(message) {
    el("feedback").textContent = message;
  }

  function renderTargetChips() {
    el("target-chips").innerHTML = game.targets.map(target => {
      const found = game.found[target.key] || 0;
      const done = found >= target.goal;
      return `<div class="target-chip ${done ? "done" : ""}" aria-label="${target.name}，已找到 ${found} 個，總共 ${target.goal} 個">
        ${iconSVG(target.key, "target-chip-icon")}
        <div><span class="target-chip-name">${target.name}</span><span class="target-chip-count">${done ? "已找齊 ✓" : `已找到 ${found} / ${target.goal}`}</span></div>
      </div>`;
    }).join("");
  }

  function updateProgress() {
    const totalFound = Object.values(game.found).reduce((a, b) => a + b, 0);
    const left = game.total - totalFound;
    el("progress-numbers").textContent = `${totalFound} / ${game.total}`;
    el("remaining-label").textContent = left === 0 ? "全部找到了！" : `還有 ${left} 個`;
    const progress = el("progress-bar");
    progress.setAttribute("aria-valuemax", String(game.total));
    progress.setAttribute("aria-valuenow", String(totalFound));
    el("progress-fill").style.width = `${100 * totalFound / game.total}%`;
    renderTargetChips();
    return left;
  }

  function makeNewRound() {
    clearTimers();
    const spec = LEVELS[config.mode][config.level - 1];
    const kindsCount = randInt(...spec.kinds);
    const picked = shuffle(Object.keys(ICONS));
    const targetKeys = picked.slice(0, kindsCount);
    const distractorKeys = picked.slice(kindsCount);
    const goals = Object.fromEntries(targetKeys.map(key => [key, 1]));

    // Spread quotas across all selected types. Every selected type appears at least once.
    const order = shuffle(targetKeys);
    for (let i = 0; i < config.count - kindsCount; i++) {
      goals[order[i % order.length]] += 1;
    }

    const cards = [];
    for (const key of targetKeys) {
      for (let i = 0; i < goals[key]; i++) cards.push({ key, target: true });
    }
    const size = NOISE_SIZES[config.noise][config.level - 1];
    const others = shuffle(distractorKeys);
    for (let i = cards.length; i < size; i++) cards.push({ key: others[(i - config.count) % others.length], target: false });

    game = {
      targets: targetKeys.map(key => ({ key, name: ICONS[key].name, goal: goals[key] })),
      found: Object.fromEntries(targetKeys.map(key => [key, 0])),
      total: config.count,
      tiles: shuffle(cards),
      paused: false,
      completed: false
    };
    el("game-mode-label").textContent = `${config.mode === "quantity" ? "數量" : "種類"}分級・${LEVEL_NAMES[config.level - 1]}`;
    el("board-size-label").textContent = `共 ${size} 張圖案卡`;
    el("game-board").style.setProperty("--cols", String(config.level === 1 ? 4 : config.level === 2 ? 5 : 6));
    el("game-board").innerHTML = game.tiles.map((tile, index) => `<button type="button" class="item-tile" data-tile-index="${index}" aria-label="${ICONS[tile.key].name}">${iconSVG(tile.key)}</button>`).join("");
    el("game-board").inert = false;
    el("pause-overlay").classList.add("is-hidden");
    el("complete-overlay").classList.add("is-hidden");
    el("hint-button").disabled = false;
    el("pause-button").disabled = false;
    el("pause-button").textContent = "暫停";
    el("new-button").disabled = false;
    updateProgress();
    setFeedback("找到目標圖案後點一下；可以依自己的速度慢慢找。");
  }

  function startGame() {
    makeNewRound();
    el("setup-screen").classList.add("is-hidden");
    el("game-screen").classList.remove("is-hidden");
    window.scrollTo({ top: 0, behavior: "instant" });
    el("game-heading").focus?.({ preventScroll: true });
  }

  function returnToSetup() {
    clearTimers();
    el("game-screen").classList.add("is-hidden");
    el("setup-screen").classList.remove("is-hidden");
    game = null;
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function markFound(index, button) {
    const tile = game.tiles[index];
    if (!tile || game.completed || game.paused || button.disabled) return;
    if (tile.target) {
      game.found[tile.key]++;
      button.disabled = true;
      button.classList.remove("hinted");
      button.classList.add("found");
      button.insertAdjacentHTML("beforeend", `<span class="tile-check" aria-hidden="true">✓</span>`);
      button.setAttribute("aria-label", `${ICONS[tile.key].name}，已找到`);
      const left = updateProgress();
      if (left === 0) {
        game.completed = true;
        el("game-board").inert = true;
        el("hint-button").disabled = true;
        el("pause-button").disabled = true;
        el("complete-text").textContent = `一共找到 ${game.total} 個圖案，做得好！可以休息一下，或選擇新的一回合。`;
        setFeedback("這一回合完成了。請依照個案狀況選擇休息或繼續。");
        el("complete-overlay").classList.remove("is-hidden");
      } else {
        setFeedback(`找到 ${ICONS[tile.key].name}！還有 ${left} 個。`);
      }
    } else {
      button.classList.add("try-again");
      setFeedback("這張不是要找的圖案，可以再看看上方的提示。");
      window.clearTimeout(feedbackTimer);
      feedbackTimer = window.setTimeout(() => button.classList.remove("try-again"), 750);
    }
  }

  function hintOne() {
    if (!game || game.paused || game.completed) return;
    window.clearTimeout(hintTimer);
    el("game-board").querySelectorAll(".hinted").forEach(tile => tile.classList.remove("hinted"));
    const remaining = [...el("game-board").querySelectorAll(".item-tile:not(:disabled)")]
      .filter(tile => game.tiles[Number(tile.dataset.tileIndex)].target);
    if (remaining.length === 0) return;
    const tile = remaining[Math.floor(Math.random() * remaining.length)];
    tile.classList.add("hinted");
    setFeedback("提示：有框線的圖案就是目標，試著找找看。");
    hintTimer = window.setTimeout(() => tile.classList.remove("hinted"), 6500);
  }

  function togglePause(forceResume = false) {
    if (!game || game.completed) return;
    game.paused = forceResume ? false : !game.paused;
    const paused = game.paused;
    el("pause-overlay").classList.toggle("is-hidden", !paused);
    el("pause-button").textContent = paused ? "繼續" : "暫停";
    el("hint-button").disabled = paused;
    el("game-board").inert = paused;
    if (paused) {
      window.clearTimeout(hintTimer);
      el("game-board").querySelectorAll(".hinted").forEach(tile => tile.classList.remove("hinted"));
      setFeedback("活動已暫停，準備好了再繼續。");
    } else {
      setFeedback("活動繼續。請看上方圖案，再到下面找找看。");
    }
  }

  // Setup choices
  document.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click", () => {
    config.mode = button.dataset.mode;
    updateSettings();
  }));
  document.querySelectorAll("[data-level]").forEach(button => button.addEventListener("click", () => {
    config.level = Number(button.dataset.level);
    updateSettings();
  }));
  document.querySelectorAll("[data-noise]").forEach(button => button.addEventListener("click", () => {
    config.noise = button.dataset.noise;
    updateSettings();
  }));
  el("count-options").addEventListener("click", event => {
    const button = event.target.closest("[data-count]");
    if (!button) return;
    config.count = Number(button.dataset.count);
    renderCountControls();
  });

  // Game interactions
  el("start-button").addEventListener("click", startGame);
  el("back-button").addEventListener("click", returnToSetup);
  el("complete-back-button").addEventListener("click", returnToSetup);
  el("new-button").addEventListener("click", makeNewRound);
  el("again-button").addEventListener("click", makeNewRound);
  el("hint-button").addEventListener("click", hintOne);
  el("pause-button").addEventListener("click", () => togglePause());
  el("resume-button").addEventListener("click", () => togglePause(true));
  el("game-board").addEventListener("click", event => {
    const tile = event.target.closest("[data-tile-index]");
    if (tile) markFound(Number(tile.dataset.tileIndex), tile);
  });

  // Decorative sample icons are marked hidden from assistive technology.
  el("hero-sample").innerHTML = ["pumpkin", "ghost", "bat"].map((key, i) => `<div class="art-piece" style="--rotate:${[-9, 11, -13][i]}deg">${iconSVG(key)}</div>`).join("");
  el("preview-icons").innerHTML = ["pumpkin", "ghost", "witchhat", "spider", "mummy", "bat"].map(key => `<div class="preview-icon">${iconSVG(key)}<span>${ICONS[key].name}</span></div>`).join("");
  updateSettings();
})();
