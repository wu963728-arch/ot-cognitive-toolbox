'use strict';

/* Halloween Visual Search | Standalone, offline-friendly, no external libraries */
const ITEMS = {
  pumpkin: { name: '南瓜', art: `
    <path d="M47 19Q48 9 59 10" fill="none" stroke="#50794b" stroke-width="9" stroke-linecap="round"/>
    <path d="M48 18c-10-8-17-3-18 6 11 3 17 2 18-6Z" fill="#6da76c"/>
    <ellipse cx="50" cy="57" rx="35" ry="30" fill="#ee822d" stroke="#9e4e26" stroke-width="3"/>
    <ellipse cx="36" cy="57" rx="18" ry="29" fill="#ff9e40"/>
    <ellipse cx="64" cy="57" rx="18" ry="29" fill="#f89235"/>
    <ellipse cx="50" cy="57" rx="18" ry="30" fill="#ffa84e"/>
    <path d="m29 48 8-11 8 11Zm26 0 8-11 8 11Z" fill="#523346"/>
    <path d="m45 54 5-8 5 8Z" fill="#523346"/>
    <path d="M30 61q20 24 40 0l-7 3-4-3-7 6-6-6-5 4-5-4Z" fill="#523346"/>
    <path d="M25 62q-5-17 4-27M76 39q9 18 0 31" fill="none" stroke="#df732b" stroke-width="3" opacity=".45"/>`},
  ghost: { name: '幽靈', art: `
    <path d="M22 82V44C22 25 34 14 50 14s28 11 28 30v38L66 73l-12 10-11-9-11 9Z" fill="#fff" stroke="#8899ba" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="40" cy="48" rx="5" ry="8" fill="#413753"/><ellipse cx="60" cy="48" rx="5" ry="8" fill="#413753"/>
    <ellipse cx="50" cy="65" rx="5" ry="7" fill="#7e617d"/><ellipse cx="30" cy="59" rx="7" ry="4" fill="#ffc3d1"/><ellipse cx="70" cy="59" rx="7" ry="4" fill="#ffc3d1"/>
    <path d="M28 35q5-12 15-13" stroke="#dce4fa" stroke-width="4" fill="none" stroke-linecap="round"/>`},
  bat: { name: '蝙蝠', art: `
    <path d="M50 45 38 34 34 43Q19 22 6 26q11 9 4 20Q23 39 25 65q12-12 25-5 13-7 25 5 2-26 15-19-7-11 4-20Q81 22 66 43l-4-9Z" fill="#7d5b9b" stroke="#473650" stroke-width="3" stroke-linejoin="round"/>
    <path d="M39 43 40 29 50 37 60 29l1 14" fill="#523d70" stroke="#473650" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="50" cy="54" rx="13" ry="21" fill="#5d466f" stroke="#473650" stroke-width="3"/>
    <circle cx="44" cy="49" r="3.7" fill="#f9d288"/><circle cx="56" cy="49" r="3.7" fill="#f9d288"/>
    <path d="m47 59 3 3 3-3" fill="none" stroke="#f7d3b7" stroke-width="2" stroke-linecap="round"/>`},
  spider: { name: '蜘蛛', art: `
    <g stroke="#554666" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M34 49 18 37 8 40M34 58 15 55 5 65M36 68 22 78 17 88M66 49 82 37 92 40M66 58 85 55 95 65M64 68 78 78 83 88M38 42 28 24 17 20M62 42 72 24 83 20"/></g>
    <circle cx="50" cy="60" r="23" fill="#8867aa" stroke="#554666" stroke-width="3"/>
    <circle cx="50" cy="34" r="14" fill="#9575b8" stroke="#554666" stroke-width="3"/>
    <circle cx="44" cy="34" r="4" fill="white"/><circle cx="56" cy="34" r="4" fill="white"/><circle cx="44" cy="35" r="2" fill="#3e354e"/><circle cx="56" cy="35" r="2" fill="#3e354e"/>
    <circle cx="42" cy="59" r="3" fill="#bda4db"/><circle cx="57" cy="68" r="4" fill="#bda4db"/>`},
  hat: { name: '巫師帽', art: `
    <path d="M48 11 19 71q25 18 62-1L53 12Z" fill="#58416d" stroke="#382e49" stroke-width="3" stroke-linejoin="round"/>
    <path d="M48 12Q50 29 67 38L53 12Z" fill="#81609b"/>
    <path d="M27 57q25 11 45 0l9 13q-31 16-62 1Z" fill="#e9a04b" stroke="#382e49" stroke-width="2"/>
    <rect x="43" y="60" width="17" height="13" rx="2" fill="#ffdf84" stroke="#815437" stroke-width="2"/><rect x="48" y="63" width="7" height="7" rx="1" fill="#98663e"/>
    <ellipse cx="50" cy="79" rx="42" ry="10" fill="#58416d" stroke="#382e49" stroke-width="3"/>
    <path d="m55 29 3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1Z" fill="#ffc97f"/>`},
  mummy: { name: '木乃伊', art: `
    <rect x="29" y="10" width="42" height="80" rx="20" fill="#ead9b9" stroke="#9e8d7c" stroke-width="3"/>
    <path d="M30 22 70 35M29 34 70 47M30 54 70 67M30 71 70 84M30 44 66 14M32 62 70 40M33 81 70 58" stroke="#b6aa9c" stroke-width="9" fill="none"/>
    <path d="M30 22 70 35M29 34 70 47M30 54 70 67M30 71 70 84M30 44 66 14M32 62 70 40M33 81 70 58" stroke="#fff1d8" stroke-width="6" fill="none"/>
    <rect x="32" y="36" width="36" height="17" rx="8" fill="#483f4e"/>
    <ellipse cx="43" cy="44" rx="4" ry="5" fill="white"/><ellipse cx="58" cy="44" rx="4" ry="5" fill="white"/>
    <circle cx="44" cy="44" r="2.2" fill="#382f46"/><circle cx="57" cy="44" r="2.2" fill="#382f46"/>
    <path d="M33 72 70 84" stroke="#fff1d8" stroke-width="6"/>`},
  candy: { name: '糖果', art: `
    <path d="m26 38-19-9 5 18-5 17 21-6ZM74 38l19-9-5 18 5 17-21-6Z" fill="#9fcef5" stroke="#527f9e" stroke-width="3" stroke-linejoin="round"/>
    <rect x="23" y="32" width="54" height="36" rx="15" fill="#ff9aa9" stroke="#ad567f" stroke-width="3"/>
    <path d="m39 33 13 34m-2-34 13 34" fill="none" stroke="#ffe6ed" stroke-width="10"/>
    <path d="M25 49h50" fill="none" stroke="#eb799b" stroke-width="2" opacity=".6"/>`},
  cat: { name: '黑貓', art: `
    <path d="M73 72q21 1 15-23" fill="none" stroke="#504053" stroke-width="9" stroke-linecap="round"/>
    <ellipse cx="51" cy="68" rx="25" ry="22" fill="#49404f" stroke="#322d3b" stroke-width="3"/>
    <path d="M24 36 21 12l20 12q9-4 18 0l20-12-3 24q4 13-7 24-9 10-30 3Q20 55 24 36Z" fill="#49404f" stroke="#302e3d" stroke-width="3" stroke-linejoin="round"/>
    <path d="m26 22 10 8-9 7m46-15-10 8 9 7" fill="#e7a3ad"/>
    <ellipse cx="39" cy="44" rx="6" ry="7" fill="#bdde88"/><ellipse cx="61" cy="44" rx="6" ry="7" fill="#bdde88"/>
    <ellipse cx="40" cy="44" rx="2" ry="5" fill="#302d39"/><ellipse cx="60" cy="44" rx="2" ry="5" fill="#302d39"/>
    <path d="m47 54 3 3 3-3-3-2Z" fill="#f9abb5"/>
    <path d="M33 57 17 53m16 8-16 2m50-6 16-4m-16 8 16 2" stroke="#bcb0c0" stroke-width="2" fill="none"/>
    <path d="M38 85v5m24-5v5" stroke="#322d3b" stroke-width="9" stroke-linecap="round"/>`},
  skull: { name: '骷髏頭', art: `
    <path d="M50 12c-23 0-35 16-35 36 0 13 7 20 15 23v13q20 9 40 0V71c8-3 15-10 15-23 0-20-12-36-35-36Z" fill="#fff2d8" stroke="#988d85" stroke-width="3"/>
    <ellipse cx="36" cy="47" rx="12" ry="14" fill="#5b5267"/><ellipse cx="64" cy="47" rx="12" ry="14" fill="#5b5267"/>
    <path d="m50 61-6 8h12Z" fill="#5b5267"/>
    <path d="M35 81h30M43 77v10m14-10v10" stroke="#9e948a" stroke-width="3" stroke-linecap="round"/>
    <path d="M24 36q6-16 18-17" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`},
  cauldron: { name: '魔法鍋', art: `
    <circle cx="42" cy="23" r="7" fill="#b3ecb3" stroke="#70a779" stroke-width="2"/><circle cx="62" cy="14" r="5" fill="#b3ecb3" stroke="#70a779" stroke-width="2"/><circle cx="56" cy="29" r="4" fill="#b3ecb3"/>
    <path d="M18 49q-6-28 9-19m55 19q6-28-9-19" fill="none" stroke="#6d5b78" stroke-width="6" stroke-linecap="round"/>
    <path d="M21 46h58v11q0 24-29 27Q21 81 21 57Z" fill="#655171" stroke="#423449" stroke-width="3"/>
    <ellipse cx="50" cy="45" rx="34" ry="11" fill="#8bcf96" stroke="#423449" stroke-width="4"/>
    <path d="M36 83v7m28-7v7" stroke="#423449" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="42" cy="43" rx="6" ry="3" fill="#bde9ae"/><ellipse cx="59" cy="47" rx="4" ry="2" fill="#bde9ae"/>`},
  broom: { name: '掃帚', art: `
    <path d="M70 13 44 65" stroke="#9c6948" stroke-width="9" stroke-linecap="round"/>
    <path d="M42 56 18 83q20 9 36-1l2-19Z" fill="#e9ae65" stroke="#99663e" stroke-width="3" stroke-linejoin="round"/>
    <path d="m26 79 20-20M36 83l11-23M46 83l4-20" stroke="#c7894a" stroke-width="3"/>
    <path d="m37 61 18 9" stroke="#695875" stroke-width="7" stroke-linecap="round"/>
    <path d="M75 11q2-5 8-5" fill="none" stroke="#e6a97a" stroke-width="3" stroke-linecap="round"/>`},
  potion: { name: '魔法藥水', art: `
    <path d="M41 15h18v28l14 19q9 14-6 23H33q-15-9-6-23l14-19Z" fill="#d6eafd" stroke="#6a8ca7" stroke-width="3" stroke-linejoin="round"/>
    <path d="M29 62q20 7 42 0 10 17-4 23H33Q19 79 29 62Z" fill="#a8d782"/>
    <rect x="38" y="9" width="24" height="12" rx="4" fill="#a97c5a" stroke="#6f5347" stroke-width="3"/>
    <circle cx="40" cy="69" r="5" fill="#dff5ad"/><circle cx="59" cy="77" r="3" fill="#dff5ad"/>
    <path d="m50 48 4 7-4 7-4-7Z" fill="#fff8cf"/>`}
};

const PRESETS = {
  quantity: [
    {types:[1,2], counts:[6,7,8], distractors:{low:2,standard:6,high:10}, details:'1–2 種目標 · 找 6–8 個', description:'從少量搜尋目標開始，可選擇 1 或 2 種物品。'},
    {types:[2,3], counts:[8], distractors:{low:5,standard:10,high:14}, details:'2–3 種目標 · 找 8 個', description:'維持 8 個搜尋目標，練習同時注意 2 或 3 種物品。'},
    {types:[2,3], counts:[10], distractors:{low:8,standard:14,high:18}, details:'2–3 種目標 · 找 10 個', description:'增加至 10 個搜尋目標，延長視覺搜尋與持續注意。'}
  ],
  variety: [
    {types:[1,1], counts:[6,7,8], distractors:{low:2,standard:6,high:10}, details:'1 種目標 · 找 6–8 個', description:'只尋找 1 種物品，先建立單一圖像辨識能力。'},
    {types:[2,3], counts:[8], distractors:{low:5,standard:10,high:14}, details:'2–3 種目標 · 找 8 個', description:'增加辨識種類，同時追蹤多種目標。'},
    {types:[4,5], counts:[10], distractors:{low:9,standard:16,high:21}, details:'4–5 種目標 · 找 10 個', description:'需要同時辨識 4 或 5 種物品，練習注意力轉換與視覺區辨。'}
  ]
};

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'halloween-visual-search-settings-v1';
const DEFAULTS = {mode:'quantity',level:1,types:1,count:6,distractors:'standard',selectionMode:'random',selected:[],showNames:false,showTimer:false,sound:false};
let config = loadSettings();
let round = null;
let gamePhase = 'idle';
let hintCellId = null;
let audioContext = null;

function getPreset(){return PRESETS[config.mode][config.level-1];}
function loadSettings(){
  try{
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if(!value || typeof value!=='object')return {...DEFAULTS};
    const s = {...DEFAULTS,...value};
    if(!PRESETS[s.mode])s.mode='quantity';
    if(![1,2,3].includes(s.level))s.level=1;
    const preset = PRESETS[s.mode][s.level-1];
    if(!Number.isInteger(s.types) || s.types<preset.types[0] || s.types>preset.types[1])s.types=preset.types[0];
    if(!preset.counts.includes(s.count))s.count=preset.counts[0];
    if(!['low','standard','high'].includes(s.distractors))s.distractors='standard';
    if(!['random','manual'].includes(s.selectionMode))s.selectionMode='random';
    s.selected = Array.isArray(s.selected) ? [...new Set(s.selected.filter(x=>Object.hasOwn(ITEMS,x)))].slice(0,s.types) : [];
    for(const key of ['showNames','showTimer','sound'])s[key]=Boolean(s[key]);
    return s;
  }catch(e){return {...DEFAULTS};}
}
function saveSettings(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(config));}catch(e){/* Private browsing may disable storage */}}
function escapeHtml(text){return String(text).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function iconSvg(id,cls=''){
  return `<svg class="icon-svg ${cls}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${ITEMS[id].art}</svg>`;
}
function shuffle(array){
  const copy=[...array];
  for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
  return copy;
}
function renderSettings(){
  const p=getPreset();
  document.querySelectorAll('[data-mode]').forEach(btn=>{
    const active=btn.dataset.mode===config.mode;
    btn.classList.toggle('is-selected',active);btn.setAttribute('aria-pressed',String(active));
  });
  $('levelList').innerHTML=PRESETS[config.mode].map((level,i)=>{
    const chosen=config.level===i+1;
    return `<button type="button" class="level-option ${chosen?'is-selected':''}" data-level="${i+1}" aria-pressed="${chosen}"><span class="level-symbol">LV ${i+1}</span><span class="level-copy"><strong>分級 ${i+1}</strong><small>${level.details}</small></span><span class="level-radio" aria-hidden="true"></span></button>`;
  }).join('');
  $('levelDescription').textContent=p.description;
  const typeOptions=[];
  for(let i=p.types[0];i<=p.types[1];i++)typeOptions.push(`<option value="${i}">${i} 種物品</option>`);
  $('typesSelect').innerHTML=typeOptions.join('');$('typesSelect').value=String(config.types);
  $('countSelect').innerHTML=p.counts.map(n=>`<option value="${n}">${n} 個物品</option>`).join('');
  $('countSelect').value=String(config.count);
  $('distractorsSelect').value=config.distractors;
  for(const [key,id] of [['showNames','showNamesCheck'],['showTimer','showTimerCheck'],['sound','soundCheck']])$(id).checked=config[key];
  for(const [value,id] of [['random','randomBtn'],['manual','manualBtn']]){
    const active=config.selectionMode===value;
    $(id).classList.toggle('is-selected',active);$(id).setAttribute('aria-pressed',String(active));
  }
  $('manualBox').hidden=config.selectionMode!=='manual';
  if(config.selectionMode==='manual'){
    const num=config.selected.length;
    $('manualInstruction').textContent=`請選擇 ${config.types} 種物品；目前已選 ${num} 種。`;
    $('iconPicker').innerHTML=Object.entries(ITEMS).map(([id,item])=>{
      const selected=config.selected.includes(id);
      const blocked=!selected && num>=config.types;
      return `<button type="button" class="pick-item ${selected?'is-selected':''}" data-pick="${id}" aria-pressed="${selected}" ${blocked?'disabled':''}>${iconSvg(id)}<span>${item.name}</span></button>`;
    }).join('');
  }
  const valid=config.selectionMode==='random'||config.selected.length===config.types;
  $('startBtn').disabled=!valid;
  $('startBtnText').textContent=gamePhase==='idle'?'開始遊戲':'套用設定・新一局';
  $('startHint').textContent=valid?'不計分排名、沒有時間限制，可以依個案步調完成。':`還需要選 ${config.types-config.selected.length} 種目標物品才能開始。`;
  saveSettings();
}

function beginGame(){
  if(config.selectionMode==='manual'&&config.selected.length!==config.types)return;
  if($('resultDialog').open)$('resultDialog').close();
  const p=getPreset();
  const chosen=config.selectionMode==='manual'?[...config.selected]:shuffle(Object.keys(ITEMS)).slice(0,config.types);
  const goal=config.count;
  const targets=[];
  for(let i=0;i<goal;i++)targets.push(chosen[i % chosen.length]);
  const noTarget=Object.keys(ITEMS).filter(id=>!chosen.includes(id));
  const distractors=[];
  const shuffledOthers=shuffle(noTarget);
  for(let i=0;i<p.distractors[config.distractors];i++)distractors.push(shuffledOthers[i%shuffledOthers.length]);
  const cells=shuffle([
    ...shuffle(targets).map(type=>({id:'cell-'+cryptoSafeId(),type,isTarget:true,found:false})),
    ...shuffle(distractors).map(type=>({id:'cell-'+cryptoSafeId(),type,isTarget:false,found:false}))
  ]);
  round={mode:config.mode,level:config.level,types:chosen,goal,distraction:config.distractors,distractorCount:distractors.length,
    cells,found:0,misses:0,startedAt:Date.now(),pausedAt:null,pausedMs:0,finishedAt:null,showTimer:config.showTimer,createdAt:new Date(),
    totals:Object.fromEntries(chosen.map(t=>[t,targets.filter(v=>v===t).length])),
    foundByType:Object.fromEntries(chosen.map(t=>[t,0]))};
  gamePhase='playing';hintCellId=null;
  $('emptyState').hidden=true;$('gameBoard').hidden=false;
  $('targetsArea').hidden=false;$('statsRow').hidden=false;$('gameActions').hidden=false;
  $('gameTitle').textContent='找找看，這些物品躲在哪裡？';
  $('gameSubline').textContent='對照任務卡，點選畫面中所有符合的物品。';
  $('levelIndicator').textContent=`${round.mode==='quantity'?'數量':'種類'} · 分級 ${round.level}`;
  $('gameBoard').style.setProperty('--cols',round.level===1?'4':round.level===2?'5':'6');
  $('gameBoard').style.setProperty('--board-max',round.level===1?'520px':round.level===2?'650px':'770px');
  $('gameBoard').innerHTML=round.cells.map(cell=>`<button type="button" class="search-tile ${config.showNames?'with-name':''}" data-cell="${cell.id}" aria-label="${ITEMS[cell.type].name}" title="${ITEMS[cell.type].name}">${iconSvg(cell.type)}${config.showNames?`<span class="tile-name">${ITEMS[cell.type].name}</span>`:''}</button>`).join('');
  $('timerStat').hidden=!round.showTimer;
  renderTargets();renderStats();renderControls();setFeedback('看清楚目標圖片，找到了就點一下。','');
  $('gameBoard').focus?.();
  renderSettings();
}
let idCounter=0;
function cryptoSafeId(){return ++idCounter;}
function renderTargets(){
  if(!round)return;
  $('targetList').innerHTML=round.types.map(id=>{
    const count=round.foundByType[id],total=round.totals[id];
    return `<div class="target-chip ${count===total?'completed':''}">${iconSvg(id)}<span class="target-copy"><strong>${ITEMS[id].name}</strong><small>已找到 ${count} / ${total}</small></span></div>`;
  }).join('');
}
function pad(num){return String(num).padStart(2,'0');}
function elapsedSeconds(){
  if(!round)return 0;
  const end=round.finishedAt ?? Date.now();
  const paused=round.pausedMs+(round.pausedAt ? end-round.pausedAt:0);
  return Math.max(0,Math.floor((end-round.startedAt-paused)/1000));
}
function formatTime(seconds){return `${pad(Math.floor(seconds/60))}:${pad(seconds%60)}`;}
function renderStats(){
  if(!round)return;
  $('progressText').textContent=`${round.found} / ${round.goal}`;
  $('progressBar').setAttribute('aria-valuemax',String(round.goal));
  $('progressBar').setAttribute('aria-valuenow',String(round.found));
  $('progressFill').style.width=`${round.found/round.goal*100}%`;
  $('mistakesText').textContent=String(round.misses);
  $('timerText').textContent=formatTime(elapsedSeconds());
}
function renderControls(){
  $('pauseLayer').hidden=gamePhase!=='paused';
  $('hintBtn').disabled=gamePhase!=='playing';
  $('pauseBtn').disabled=gamePhase==='finished';
  $('pauseBtn').textContent=gamePhase==='paused'?'▶ 繼續':'⏸ 暫停';
}
function setFeedback(message,tone=''){
  const node=$('feedbackText');node.textContent=message;
  node.className='feedback-line'+(tone?' is-'+tone:'');
  $('screenReaderAnnounce').textContent=message;
}
function playTone(correct){
  if(!config.sound)return;
  try{
    const Ctx=window.AudioContext||window.webkitAudioContext;
    if(!Ctx)return;
    if(!audioContext)audioContext=new Ctx();
    if(audioContext.state==='suspended')audioContext.resume();
    const o=audioContext.createOscillator(),g=audioContext.createGain(),t=audioContext.currentTime;
    o.type='sine';o.frequency.setValueAtTime(correct?560:310,t);if(correct)o.frequency.linearRampToValueAtTime(730,t+.1);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.035,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.18);
    o.connect(g).connect(audioContext.destination);o.start(t);o.stop(t+.19);
  }catch(e){/* Audio is an optional accessibility enhancement */}
}
function onTileClick(event){
  const tile=event.target.closest('[data-cell]');
  if(!tile || !round || gamePhase!=='playing')return;
  const cell=round.cells.find(c=>c.id===tile.dataset.cell);
  if(!cell||cell.found)return;
  if(cell.isTarget){
    cell.found=true;round.found++;round.foundByType[cell.type]++;
    tile.classList.remove('hint');tile.classList.add('found');tile.disabled=true;
    tile.setAttribute('aria-label',`${ITEMS[cell.type].name}，已找到`);
    const check=document.createElement('span');check.className='found-check';check.textContent='✓';check.setAttribute('aria-hidden','true');tile.appendChild(check);
    hintCellId=null;
    playTone(true);renderTargets();renderStats();
    if(round.found===round.goal){finishGame();}
    else setFeedback(`找到了！${ITEMS[cell.type].name}。還剩下 ${round.goal-round.found} 個。`,'correct');
  }else{
    round.misses++;renderStats();playTone(false);
    tile.classList.add('incorrect');setTimeout(()=>tile.classList.remove('incorrect'),750);
    setFeedback('這個不是本局的目標。看看上方圖片，再找找看。','wrong');
  }
}
function showHint(){
  if(!round || gamePhase!=='playing')return;
  for(const node of $('gameBoard').querySelectorAll('.hint'))node.classList.remove('hint');
  const remaining=round.cells.filter(c=>c.isTarget&&!c.found);
  if(remaining.length===0)return;
  const selected=remaining[Math.floor(Math.random()*remaining.length)];
  hintCellId=selected.id;
  const tile=$('gameBoard').querySelector(`[data-cell="${selected.id}"]`);
  if(tile)tile.classList.add('hint');
  setFeedback(`提示：請找看看有橘色外框的「${ITEMS[selected.type].name}」。`,'');
}
function togglePause(){
  if(!round || !['playing','paused'].includes(gamePhase))return;
  if(gamePhase==='playing'){
    gamePhase='paused';round.pausedAt=Date.now();setFeedback('活動已暫停。準備好後，可以繼續尋找。');
  }else{
    gamePhase='playing';round.pausedMs+=Date.now()-round.pausedAt;round.pausedAt=null;
    setFeedback('繼續找找看吧！');
  }
  renderControls();renderStats();
}
function finishGame(){
  round.finishedAt=Date.now();gamePhase='finished';
  renderStats();renderControls();
  $('gameTitle').textContent='完成任務！所有目標都找到了 🎉';
  $('gameSubline').textContent='可以複製活動紀錄，或按「重新出題」開始下一局。';
  setFeedback(`完成了！總共找出 ${round.goal} 個物品。`,'correct');
  $('resultMetrics').innerHTML=`<div class="metric-item"><strong>${round.found}</strong><span>找到物品</span></div><div class="metric-item"><strong>${round.types.length}</strong><span>目標種類</span></div><div class="metric-item"><strong>${round.misses}</strong><span>誤按次數</span></div>`;
  $('resultDetails').textContent=`${round.mode==='quantity'?'數量分級':'種類分級'} Lv.${round.level} · ${round.distractorCount} 個干擾物`+(round.showTimer?` · 用時 ${formatTime(elapsedSeconds())}`:'');
  $('copyStatus').textContent='';
  if(!$('resultDialog').open)$('resultDialog').showModal();
}
function makeReport(){
  if(!round)return '';
  return [
    '【萬聖節視知覺搜尋・活動紀錄】',
    `日期：${round.createdAt.toLocaleString('zh-TW')}`,
    `模式：${round.mode==='quantity'?'數量分級':'種類分級'}`,
    `分級：${round.level}`,
    `目標物品：${round.types.map(t=>ITEMS[t].name+' '+round.totals[t]+'個').join('、')}`,
    `目標總數：${round.goal}個`,
    `干擾物數：${round.distractorCount}個（${{low:'少量',standard:'標準',high:'較多'}[round.distraction]}）`,
    `找到：${round.found}個`,
    `誤按：${round.misses}次`,
    `活動時間：${formatTime(elapsedSeconds())}`,
    `結果：${round.found===round.goal?'完成':'進行中'}`
  ].join('\n');
}
async function copyReport(){
  const report=makeReport();if(!report)return;
  try{
    if(navigator.clipboard && window.isSecureContext)await navigator.clipboard.writeText(report);
    else{
      const textarea=document.createElement('textarea');textarea.value=report;textarea.setAttribute('readonly','');textarea.style.position='fixed';textarea.style.left='-9999px';document.body.appendChild(textarea);textarea.select();
      if(!document.execCommand('copy'))throw new Error('copy unavailable');textarea.remove();
    }
    $('copyStatus').textContent='活動紀錄已複製，可以貼到您的紀錄表。';
  }catch(e){$('copyStatus').textContent='此瀏覽器無法自動複製，請改用其他瀏覽器。';}
}
function syncTileNames(){
  if(!round)return;
  $('gameBoard').querySelectorAll('[data-cell]').forEach(tile=>{
    const cell=round.cells.find(c=>c.id===tile.dataset.cell);
    if(!cell)return;
    tile.classList.toggle('with-name',config.showNames);
    const label=tile.querySelector('.tile-name');
    if(config.showNames&&!label){tile.insertAdjacentHTML('beforeend',`<span class="tile-name">${ITEMS[cell.type].name}</span>`);}
    else if(!config.showNames&&label)label.remove();
  });
}
function bindEvents(){
  $('modeTabs').addEventListener('click',e=>{
    const btn=e.target.closest('[data-mode]');if(!btn)return;
    config.mode=btn.dataset.mode;config.level=1;
    const p=getPreset();config.types=p.types[0];config.count=p.counts[0];config.selected=[];renderSettings();
  });
  $('levelList').addEventListener('click',e=>{
    const btn=e.target.closest('[data-level]');if(!btn)return;
    config.level=Number(btn.dataset.level);
    const p=getPreset();config.types=p.types[0];config.count=p.counts[0];config.selected=[];renderSettings();
  });
  $('typesSelect').addEventListener('change',e=>{config.types=Number(e.target.value);config.selected=config.selected.slice(0,config.types);renderSettings();});
  $('countSelect').addEventListener('change',e=>{config.count=Number(e.target.value);renderSettings();});
  $('distractorsSelect').addEventListener('change',e=>{config.distractors=e.target.value;renderSettings();});
  $('randomBtn').addEventListener('click',()=>{config.selectionMode='random';renderSettings();});
  $('manualBtn').addEventListener('click',()=>{config.selectionMode='manual';renderSettings();});
  $('iconPicker').addEventListener('click',e=>{
    const btn=e.target.closest('[data-pick]');if(!btn)return;
    const id=btn.dataset.pick;
    if(config.selected.includes(id))config.selected=config.selected.filter(x=>x!==id);
    else if(config.selected.length<config.types)config.selected.push(id);
    renderSettings();
  });
  for(const [key,id] of [['showNames','showNamesCheck'],['showTimer','showTimerCheck'],['sound','soundCheck']]){
    $(id).addEventListener('change',e=>{config[key]=e.target.checked;renderSettings();if(key==='showNames')syncTileNames();});
  }
  $('startBtn').addEventListener('click',beginGame);
  $('gameBoard').addEventListener('click',onTileClick);
  $('hintBtn').addEventListener('click',showHint);
  $('pauseBtn').addEventListener('click',togglePause);
  $('resumeBtn').addEventListener('click',togglePause);
  $('replayBtn').addEventListener('click',beginGame);
  $('helpBtn').addEventListener('click',()=>$('helpDialog').showModal());
  $('closeHelpBtn').addEventListener('click',()=>$('helpDialog').close());
  $('okayHelpBtn').addEventListener('click',()=>$('helpDialog').close());
  $('againBtn').addEventListener('click',beginGame);
  $('copyBtn').addEventListener('click',copyReport);
  $('closeResultBtn').addEventListener('click',()=>$('resultDialog').close());
}

function init(){
  $('emptyArt').innerHTML=iconSvg('ghost');
  bindEvents();renderSettings();
  setInterval(()=>{if(gamePhase==='playing'&&round?.showTimer)renderStats();},1000);
}
init();
