'use strict';

// 全部使用原生 JavaScript 與內嵌 SVG：離線可用，無需資料庫與外部圖片。
const OBJECTS = [
  {id:'snowflake', name:'雪花'}, {id:'tree', name:'聖誕樹'},
  {id:'scarf', name:'圍巾'}, {id:'sweater', name:'毛衣'},
  {id:'mitten', name:'手套'}, {id:'snowman', name:'雪人'},
  {id:'beanie', name:'毛帽'}, {id:'sock', name:'襪子'},
  {id:'gift', name:'禮物'}, {id:'bell', name:'鈴鐺'},
  {id:'cocoa', name:'熱可可'}, {id:'skate', name:'溜冰鞋'},
  {id:'candy', name:'拐杖糖'}, {id:'ornament', name:'彩球'},
  {id:'star', name:'星星'}, {id:'boots', name:'雪靴'}
];

const LEVELS = {
  quantity: [
    {minKinds:1,maxKinds:2,minTotal:6,maxTotal:8,defaultKinds:1,defaultTotal:6,desc:'先找 1–2 種物品，共 6–8 個；練習持續搜尋。'},
    {minKinds:2,maxKinds:3,minTotal:8,maxTotal:8,defaultKinds:2,defaultTotal:8,desc:'找 2–3 種物品，共 8 個；增加搜尋任務。'},
    {minKinds:2,maxKinds:3,minTotal:10,maxTotal:10,defaultKinds:3,defaultTotal:10,desc:'找 2–3 種物品，共 10 個；延長搜尋時間。'}
  ],
  types: [
    {minKinds:1,maxKinds:1,minTotal:6,maxTotal:8,defaultKinds:1,defaultTotal:6,desc:'只辨認 1 種物品，共找 6–8 個。'},
    {minKinds:2,maxKinds:3,minTotal:8,maxTotal:8,defaultKinds:3,defaultTotal:8,desc:'同時辨認 2–3 種物品，共找 8 個。'},
    {minKinds:4,maxKinds:5,minTotal:10,maxTotal:10,defaultKinds:4,defaultTotal:10,desc:'同時辨認 4–5 種物品，共找 10 個。'}
  ]
};
const DEFAULT_IDS = ['snowflake','tree','scarf','sweater','mitten','snowman'];
const DENSITY_COUNTS = {light:6, medium:14, busy:26};
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const chooseRandom = (array) => array[Math.floor(Math.random()*array.length)];
const shuffle = (array) => {
  const arr = array.slice();
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
  return arr;
};
const objName = (id) => OBJECTS.find(o => o.id===id)?.name ?? id;
let config = {mode:'quantity',level:1,targets:['snowflake'],total:6,density:'light',scene:'village',sound:false,showTimer:false,visual:'color'};
let game = null;
let roundNumber = 0;
let feedbackTimeout = null;
let audioContext = null;

// 每件物品為原創、簡潔的 SVG 小插畫；採固定輪廓線與色塊，避免依賴作業系統 Emoji 字型。
const SVG_SHAPES = {
  snowflake:`<g stroke="#2d98c7" stroke-width="5.5" fill="none" stroke-linecap="round"><path d="M50 9V91M9 50H91M21 21L79 79M79 21L21 79"/><path d="m39 19 11 11 11-11M39 81l11-11 11 11M19 39l11 11-11 11M81 39 70 50l11 11M21 35l14 0 0-14M79 35H65V21M21 65h14v14M79 65H65v14" stroke-width="3.4"/></g><circle cx="50" cy="50" r="7" fill="#c1f3ff" stroke="#2d98c7" stroke-width="2.5"/>`,
  tree:`<rect x="44" y="73" width="13" height="16" rx="2" fill="#956645" stroke="#294d53" stroke-width="3"/><path d="M49 12 23 46h12L17 68q31 19 66 0L65 46h12Z" fill="#38a77b" stroke="#2d6658" stroke-width="3" stroke-linejoin="round"/><path d="m49 12 0 56M27 57q23 12 45 0" stroke="#8de1a4" stroke-width="2.5" fill="none"/><circle cx="37" cy="45" r="4.5" fill="#fcd770"/><circle cx="59" cy="48" r="5" fill="#e95e81"/><circle cx="45" cy="65" r="4" fill="#a7d9ff"/><path d="m49 4 4 7 8 1-6 5 1 8-7-4-7 4 2-8-6-5 8-1Z" fill="#f7be42" stroke="#a57333" stroke-width="2"/>`,
  scarf:`<path d="M34 15q14-9 26 2l10 31-14 7-9-24-3 15-12 5L22 25q-2-8 12-10Z" fill="#e97888" stroke="#844f7b" stroke-width="3.3"/><path d="m43 44 25 10-10 27-28-10Z" fill="#f5a65b" stroke="#844f7b" stroke-width="3"/><path d="M33 21q12 11 28 6M29 35q12 9 25 6M39 55l27 10" fill="none" stroke="#ffe1b6" stroke-width="5"/><path d="m31 71-5 11m12-9-3 13m11-9-1 12m11-7 2 9" stroke="#d77d4f" stroke-width="3.4" stroke-linecap="round"/>`,
  sweater:`<path d="M33 17 22 19 7 36l15 15 10-9v40h40V42l10 9 12-16-17-17-11-2c-8 10-22 10-33 1Z" fill="#bb91d8" stroke="#5b598d" stroke-width="3.5" stroke-linejoin="round"/><path d="M32 18q18 17 36 0" fill="none" stroke="#f5d6ec" stroke-width="4"/><path d="M31 47h40M31 67h40" stroke="#f6dfbb" stroke-width="5"/><path d="m40 52 10 10 10-10m-20 10 10-10 10 10" fill="none" stroke="#7a5bac" stroke-width="3"/><path d="M32 78h40" stroke="#755e9d" stroke-width="7"/>`,
  mitten:`<path d="M34 74 26 53q-8-18 3-23 10-4 17 10V23q0-13 11-13t11 13v28q13-18 23-9 9 10-5 27L68 81Z" fill="#fa9a58" stroke="#a65d4f" stroke-width="3.7" stroke-linejoin="round"/><path d="M31 73h41v16H35Z" fill="#80bfca" stroke="#4c7d98" stroke-width="3"/><path d="M39 80h28" stroke="#eafcff" stroke-width="3" stroke-dasharray="5 5"/>`,
  snowman:`<circle cx="50" cy="66" r="26" fill="#f8fdff" stroke="#6ca6c2" stroke-width="3.5"/><circle cx="50" cy="34" r="20" fill="#f8fdff" stroke="#6ca6c2" stroke-width="3.5"/><path d="M30 19h40v6H30Z" fill="#414e77"/><path d="M39 8h23v14H39Z" fill="#414e77"/><circle cx="43" cy="31" r="2.5" fill="#3e5066"/><circle cx="57" cy="31" r="2.5" fill="#3e5066"/><path d="m49 35 17 5-17 3Z" fill="#ee9055"/><path d="M34 48q15 8 29 0l7 9-26 4-8-5Z" fill="#ec7d86"/><circle cx="51" cy="68" r="3" fill="#59728c"/><circle cx="51" cy="80" r="3" fill="#59728c"/><path d="M23 62 9 50m67 12 13-12" stroke="#82634c" stroke-width="4" stroke-linecap="round"/>`,
  beanie:`<path d="M19 57c0-28 13-43 31-43s31 15 31 43Z" fill="#77b8d9" stroke="#477b99" stroke-width="3.5"/><circle cx="50" cy="13" r="10" fill="#f6cb79" stroke="#bc9559" stroke-width="3"/><path d="M28 43q19-13 44 1M36 24q-7 16-5 30M65 24q7 17 5 30" stroke="#deeff6" stroke-width="4" fill="none"/><rect x="14" y="55" width="72" height="19" rx="8" fill="#f2a3aa" stroke="#9d657b" stroke-width="3"/><path d="M25 65h50" stroke="#fff0db" stroke-width="3" stroke-dasharray="5 6"/>`,
  sock:`<path d="M32 10h35v42q0 13 10 18l8 5q7 5 0 13-5 5-14 5H37Q15 93 13 77q-1-13 19-23Z" fill="#f28480" stroke="#aa5366" stroke-width="3.5" stroke-linejoin="round"/><path d="M32 11h35v14H32Z" fill="#fff2d2" stroke="#aa5366" stroke-width="2.5"/><path d="M32 55v18q-14 1-15 10 4 9 20 9h11V73Z" fill="#ffe0a1"/><path d="M56 87h26" stroke="#ffe0a1" stroke-width="10"/><path d="M48 38h8m-4-4v8" stroke="#fff1da" stroke-width="4" stroke-linecap="round"/>`,
  gift:`<rect x="15" y="31" width="70" height="57" rx="6" fill="#6cbbd9" stroke="#477b91" stroke-width="3.3"/><path d="M15 42h70" stroke="#eaf6fe" stroke-width="4"/><rect x="42" y="31" width="16" height="57" fill="#f3a2ae"/><path d="M15 31h70v11H15Z" fill="#8ed2ea" stroke="#477b91" stroke-width="3"/><path d="M50 31q-27 0-25-14 2-17 25 14Zm0 0q26 0 24-14Q72 1 50 31Z" fill="#f8a8af" stroke="#bb687e" stroke-width="3"/>`,
  bell:`<path d="M49 16c17 0 28 15 28 37v11l8 11H15l9-11V53c0-22 9-37 25-37Z" fill="#f2bd56" stroke="#ab7d43" stroke-width="3.8" stroke-linejoin="round"/><path d="M30 45q1-15 12-20" stroke="#ffe9a0" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="50" cy="79" r="9" fill="#cd8d4b"/><path d="M37 12Q20 0 18 15q-1 16 32 12Q83 30 81 15 79 0 63 12L50 25Z" fill="#ea8192" stroke="#a65f74" stroke-width="3"/>`,
  cocoa:`<path d="M19 34h57v34q0 17-22 18H40q-21 0-21-18Z" fill="#b9a1d8" stroke="#796ba0" stroke-width="3.7"/><ellipse cx="47.5" cy="35" rx="28" ry="9" fill="#744c43" stroke="#796ba0" stroke-width="3"/><path d="M77 44h7q14 0 11 14-3 13-18 11" fill="none" stroke="#796ba0" stroke-width="6"/><rect x="32" y="26" width="14" height="11" rx="2" fill="#fff9ea" transform="rotate(-12 38 30)"/><rect x="51" y="27" width="13" height="11" rx="2" fill="#fff9ea" transform="rotate(12 57 32)"/><path d="M28 17q-9-8 0-13m17 14q-8-8 1-13m15 11q-7-7 0-13" stroke="#7aaca9" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  skate:`<path d="M26 16h35l4 30q2 15 15 20l3 12H21q-8-9-2-22Z" fill="#95b7df" stroke="#5e789f" stroke-width="3.4"/><path d="M31 17h26l5 34-33 4Z" fill="#d1e4fa"/><path d="M24 36h34m-31 7h33" stroke="#5b86b3" stroke-width="3"/><path d="M21 80h68M25 89h62" stroke="#65747c" stroke-width="4" stroke-linecap="round"/><path d="M24 80v8m58-8v8" stroke="#65747c" stroke-width="4"/>`,
  candy:`<path d="M31 86V32c0-15 12-23 24-22q21 1 21 22 0 16-16 16-12 0-13-13" fill="none" stroke="#c85b69" stroke-width="23" stroke-linecap="round"/><path d="M31 86V32c0-15 12-23 24-22q21 1 21 22 0 16-16 16-12 0-13-13" fill="none" stroke="#fff8ea" stroke-width="15" stroke-linecap="round"/><path d="M21 66l19 10M21 44l20 9M25 23l18 14m8-26 8 18m13-8-18 12" stroke="#d65f6d" stroke-width="8"/>`,
  ornament:`<path d="M40 20h20v12H40Z" fill="#d5b468" stroke="#856d4b" stroke-width="3"/><path d="M45 20v-8q5-8 10 0v8" fill="none" stroke="#8b7e72" stroke-width="3"/><circle cx="50" cy="60" r="30" fill="#e98eac" stroke="#a65f82" stroke-width="3.5"/><path d="M32 48q17-13 35 0m-35 21q17 12 36 0" stroke="#ffced8" stroke-width="5" fill="none"/><path d="m50 46 4 8 9 1-6 6 2 9-9-5-9 5 2-9-6-6 9-1Z" fill="#fff1be"/>`,
  star:`<path d="m50 7 13 26 28 4-20 20 5 28-26-13-26 13 5-28L9 37l28-4Z" fill="#f4c65e" stroke="#aa8548" stroke-width="3.5" stroke-linejoin="round"/><path d="m50 23 7 15 17 3-12 12 3 16-15-8-15 8 3-16-12-12 17-3Z" fill="#ffe8a2"/><circle cx="50" cy="50" r="5" fill="#ffbc65"/>`,
  boots:`<path d="M17 12h27v49l16 12 3 17H9Q4 78 17 65Z" fill="#b88b6f" stroke="#6d5b57" stroke-width="3.5"/><path d="M56 13h27v45l10 15 0 17H46l-5-15 15-13Z" fill="#8facc4" stroke="#56788c" stroke-width="3.5"/><path d="M14 10h33v15H14Zm39 0h34v15H53Z" fill="#f9f4e9" stroke="#a6aba5" stroke-width="3"/><path d="M13 83h48M47 84h45" stroke="#4d5e68" stroke-width="7" stroke-linecap="round"/>`
};

function iconSvg(id) {
  return `<svg class="icon-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="presentation" aria-hidden="true">${SVG_SHAPES[id] || SVG_SHAPES.snowflake}</svg>`;
}
function currentLevel(){return LEVELS[config.mode][config.level-1];}
function setFeedback(message,temporary=false){
  clearTimeout(feedbackTimeout);
  $('#feedbackMessage').textContent=message;
  if(temporary){feedbackTimeout=setTimeout(()=>{
    $('#feedbackMessage').textContent=game?.complete?'這一回合已完成，可以開始新回合。':'觀察上方任務圖示，點選一模一樣的物品。';
  },3600);}
}
function updateSettings(){
  const lvl=currentLevel();
  $$('.mode-btn').forEach(el=>{const active=el.dataset.mode===config.mode;el.classList.toggle('selected',active);el.setAttribute('aria-pressed',String(active));});
  $$('.level-btn').forEach(el=>{const active=Number(el.dataset.level)===config.level;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));});
  $$('.density-btn').forEach(el=>{const active=el.dataset.density===config.density;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));});
  $$('.visual-btn').forEach(el=>{const active=el.dataset.visual===config.visual;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));});
  $('#levelConstraint').textContent=`${lvl.minKinds===lvl.maxKinds?lvl.minKinds:`${lvl.minKinds}–${lvl.maxKinds}`} 種／${lvl.minTotal===lvl.maxTotal?lvl.minTotal:`${lvl.minTotal}–${lvl.maxTotal}`} 個`;
  $('#levelDescription').textContent=lvl.desc;
  $('#catalog').innerHTML=OBJECTS.map(o=>{
    const active=config.targets.includes(o.id);
    return `<button type="button" class="catalog-item ${active?'selected':''}" data-choice="${o.id}" aria-pressed="${active}" aria-label="${o.name}${active?'，已選取':''}">${iconSvg(o.id)}<span>${o.name}</span><span class="catalog-check" aria-hidden="true">✓</span></button>`;
  }).join('');
  $('#selectionNote').textContent=`已選 ${config.targets.length} 種（本級可選 ${lvl.minKinds}${lvl.minKinds!==lvl.maxKinds?`–${lvl.maxKinds}`:''} 種）`;
  $('#countChoices').innerHTML=Array.from({length:lvl.maxTotal-lvl.minTotal+1},(_,i)=>{
    const n=lvl.minTotal+i;
    return `<button type="button" class="count-choice ${n===config.total?'selected':''}" data-total="${n}" aria-pressed="${n===config.total}">${n} 個</button>`;
  }).join('');
  $('#countValue').textContent=`${config.total} 個`;
  $('#sceneSelect').value=config.scene;
  $('#soundToggle').checked=config.sound;
  $('#timerToggle').checked=config.showTimer;
  if(!game){renderSession();}
}
// 色彩模式屬於顯示設定，立即生效，不會更改答案、隨機位置、計時或進度。
function setVisualMode(mode){
  if(!['color','gray','high'].includes(mode))return;
  config.visual=mode;
  document.body.classList.toggle('visual-gray',mode==='gray');
  document.body.classList.toggle('visual-high',mode==='high');
  $$('.visual-btn').forEach(el=>{
    const active=el.dataset.visual===mode;
    el.classList.toggle('active',active);
    el.setAttribute('aria-pressed',String(active));
  });
  const modeDesc={color:'彩色',gray:'黑白灰階',high:'高對比黑白'};
  $('#visualHelp').textContent=mode==='color'
    ?'目前為彩色畫面。可在進行中切換，不重置題目或計分。'
    :mode==='gray'
      ?'目前為黑白灰階：所有顏色都改成不同明暗，保留圖案細節。'
      :'目前為高對比黑白：去除顏色並強化物品明暗對比；細節可能較少。';
  $('#visualQuickBtn').textContent=mode==='color'?'◐ 黑白畫面':'🎨 切回彩色';
  $('#visualQuickBtn').setAttribute('aria-pressed',String(mode!=='color'));
  $('#visualQuickBtn').title=mode==='color'?'立即切換成黑白灰階':'立即切回彩色；側邊欄可選高對比黑白';
}
function switchLevel({mode=config.mode,level=config.level}){
  config.mode=mode;config.level=level;
  const lvl=currentLevel();
  const pool=[...new Set([...config.targets,...DEFAULT_IDS,...OBJECTS.map(o=>o.id)])];
  config.targets=pool.slice(0,lvl.defaultKinds);
  config.total=lvl.defaultTotal;
  updateSettings();
  if(game&&!game.complete)setFeedback('新設定已選好，按「開始新回合」即可套用。',true);
}
function goalDistribution(ids,total){
  const goals=Object.fromEntries(ids.map(id=>[id,0]));
  for(let i=0;i<total;i++)goals[ids[i%ids.length]]++;
  return goals;
}
function renderSession(){
  const goals=game?game.goals:goalDistribution(config.targets,config.total);
  const found=game?game.foundCounts:Object.fromEntries(config.targets.map(id=>[id,0]));
  const total=game?game.total:config.total;
  const foundTotal=game?game.foundTotal:0;
  $('#foundCount').textContent=String(foundTotal);
  $('#goalCount').textContent=String(total);
  $('#progressFill').style.width=`${total?foundTotal/total*100:0}%`;
  $('#progressTrack').setAttribute('aria-valuemax',String(total));
  $('#progressTrack').setAttribute('aria-valuenow',String(foundTotal));
  $('#roundTag').textContent=game?`ROUND ${String(game.round).padStart(2,'0')} • ${game.mode==='quantity'?'數量分級':'種類分級'} ${game.level}`:'READY TO PLAY';
  $('#sessionTitle').textContent=game?(game.complete?'所有冬季寶物都找到了！':'尋找冬季寶物，準備出發！'):'準備好找冬季物品了嗎？';
  $('#sessionSubtitle').textContent=game?`這回合：${Object.keys(goals).length} 種目標，共 ${total} 個；點到目標就算成功。`:'請選擇左側設定，再按「開始新回合」。';
  $('#targetStrip').innerHTML=Object.entries(goals).map(([id,count])=>{
    const n=found[id]||0;
    return `<div class="target-chip ${n===count?'completed':''}" aria-label="${objName(id)}：${n} / ${count} 個已找到">${iconSvg(id)}<div><div class="target-label">${objName(id)}</div><div class="target-score">${n} / ${count} 個 ${n===count?'✓':''}</div></div></div>`;
  }).join('');
  $('#timerReadout').hidden=!game?.showTimer;
  if(game?.showTimer)updateTimer();
}
function makePositions(items){
  const slots=shuffle(Array.from({length:40},(_,i)=>i));
  items.forEach((item,i)=>setPosition(item,slots[i]));
}
function setPosition(item,slot){
  const col=slot%8,row=Math.floor(slot/8);
  item.slot=slot;
  item.x=Math.min(952,Math.max(48,61+col*124+Math.round((Math.random()-.5)*31)));
  item.y=Math.min(630,Math.max(52,85+row*127+Math.round((Math.random()-.5)*23)));
  item.angle=Math.round((Math.random()-.5)*27);
}
function makeGameItems(){
  const goals=goalDistribution(config.targets,config.total);
  const targetIds=Object.entries(goals).flatMap(([id,count])=>Array(count).fill(id));
  const distractorIds=OBJECTS.map(o=>o.id).filter(id=>!config.targets.includes(id));
  const distractors=Array.from({length:DENSITY_COUNTS[config.density]},()=>chooseRandom(distractorIds));
  const items=shuffle([...targetIds.map(id=>({id,target:true,found:false})),...distractors.map(id=>({id,target:false,found:false}))]);
  items.forEach((item,i)=>item.uid=`item-${i}`);
  makePositions(items);
  return {goals,items};
}
function renderBoard(){
  $('#boardObjects').innerHTML=game.items.map((item)=>{
    return `<button class="object-token ${item.found?'found':''}" type="button" data-item="${item.uid}" aria-label="${objName(item.id)}${item.found?'，已找到':''}" ${item.found?'disabled':''} style="left:${item.x/10}%;top:${item.y/6.8}%;--r:${item.angle}deg">${iconSvg(item.id)}</button>`;
  }).join('');
}
function sceneBackground(scene,density){
  const defs=`<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#cae8f6"/><stop offset="1" stop-color="#e9f4fc"/></linearGradient><linearGradient id="warm" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe9d9"/><stop offset="1" stop-color="#f2dbeb"/></linearGradient><pattern id="knit" width="62" height="62" patternUnits="userSpaceOnUse"><path d="M0 31 15 12 31 31 46 12 62 31M0 45l15 17 16-17 15 17 16-17" stroke="#b9d2db" stroke-width="5" fill="none" opacity=".55"/><circle cx="31" cy="10" r="3" fill="#ccbacb"/></pattern></defs>`;
  let svg='';
  if(scene==='village'){
    svg=`<rect width="1000" height="680" fill="url(#sky)"/><circle cx="854" cy="104" r="67" fill="#fff9e2" opacity=".85"/>
      <path d="M0 315Q125 255 230 305T530 290T1000 297V680H0Z" fill="#d4eaf4"/>
      <path d="M0 416Q170 354 345 411T683 394T1000 401V680H0Z" fill="#eef9fd"/>
      <g opacity=".75"><path d="M100 318l42-90 45 90Z" fill="#8fc4be"/><path d="M114 282h55l-27-66Z" fill="#78b8ad"/><path d="M808 316l47-103 49 103Z" fill="#87bdb6"/><path d="M826 276h59l-31-79Z" fill="#6fabaa"/></g>
      <g opacity=".55"><path d="M208 332v-86h105v86Z" fill="#c3a9bd"/><path d="m191 249 70-52 69 52Z" fill="#98a9c5"/><rect x="244" y="268" width="30" height="33" rx="3" fill="#ffe3ab"/><path d="M678 339v-98h115v98Z" fill="#cfb0ae"/><path d="m658 245 78-57 80 57Z" fill="#8eb2cb"/><rect x="720" y="271" width="32" height="35" rx="3" fill="#ffe3ab"/></g>
      <path d="M0 565Q205 524 401 574T1000 552V680H0Z" fill="#fbfdff" opacity=".74"/>`;
  }else if(scene==='sweater'){
    svg=`<rect width="1000" height="680" fill="#f5eef2"/><rect width="1000" height="680" fill="url(#knit)"/>
    <path d="M0 0H250V680H0Z" fill="#e1f1ed" opacity=".53"/><path d="M500 0h250v680H500Z" fill="#e5e9f8" opacity=".49"/>
    <path d="M0 136H1000M0 336H1000M0 536H1000" stroke="#ffffff" stroke-width="24" opacity=".54"/>
    <g fill="none" stroke="#cfbdc7" stroke-width="6" opacity=".5"><circle cx="110" cy="130" r="43"/><circle cx="415" cy="497" r="47"/><circle cx="826" cy="274" r="51"/></g>`;
  }else{
    svg=`<rect width="1000" height="680" fill="url(#warm)"/>
    <path d="M0 0h1000v133H0Z" fill="#f6c5b9" opacity=".35"/><path d="M0 525h1000v155H0Z" fill="#edf4eb"/>
    <path d="M0 158Q250 222 500 158T1000 158" fill="none" stroke="#ae8e99" stroke-width="5" opacity=".5"/>
    <g fill="#f5dfae" stroke="#c0a1a0" stroke-width="2" opacity=".7"><path d="M162 174q18 34 36 0v-25h-36Z"/><path d="M401 174q18 34 36 0v-25h-36Z"/><path d="M672 175q18 34 36 0v-25h-36Z"/><path d="M872 179q18 34 36 0v-25h-36Z"/></g>
    <g opacity=".4"><rect x="90" y="462" width="165" height="112" rx="9" fill="#b6c6d9"/><rect x="312" y="443" width="150" height="122" rx="9" fill="#d5a8a3"/><rect x="740" y="469" width="162" height="103" rx="9" fill="#d2acc9"/></g>`;
  }
  const rng=(i,m)=>((i*97+47)%m);
  const n=density==='light'?15:density==='medium'?38:80;
  let snow='';
  for(let i=0;i<n;i++){
    const x=(rng(i*13,981)+9),y=(rng(i*17,655)+12),r=2+(i%4)*1.6;
    snow+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${scene==='market'?'#fff2d8':'#fff'}" opacity="${density==='busy'?.55:.68}"/>`;
  }
  let decor='';
  if(density==='busy'){
    for(let i=0;i<20;i++){
      const x=25+rng(i*29,950),y=25+rng(i*31,620);
      decor+=`<g transform="translate(${x},${y}) rotate(${i*23})" stroke="${scene==='market'?'#bf999d':'#8cb6c5'}" stroke-width="2.6" opacity=".28"><path d="M-12 0H12M0-12V12M-8-8 8 8M8-8l-16 16"/></g>`;
    }
  }
  return defs+svg+snow+decor;
}
function setScene(){
  const scene=game?.scene||config.scene,density=game?.density||config.density;
  $('#gameBoard').className=`game-board scene-${scene}`;
  $('#sceneSvg').innerHTML=sceneBackground(scene,density);
}
function updateToolbar(){
  const inProgress=Boolean(game&&!game.complete);
  $('#hintBtn').disabled=!inProgress||game.paused;
  $('#pauseBtn').disabled=!inProgress;
  $('#reshuffleBtn').disabled=!inProgress||game.paused;
  $('#pauseBtn').textContent=game?.paused?'▶ 繼續':'⏸ 暫停';
  $('#gameStatus').textContent=game?(game.complete?'任務完成':game.paused?'遊戲暫停':'尋寶進行中'):'等待開始';
  $('.game-status').classList.toggle('is-playing',inProgress&&!game.paused);
}
function startGame(){
  const made=makeGameItems();
  roundNumber++;
  game={...made,round:roundNumber,total:config.total,mode:config.mode,level:config.level,
    scene:config.scene,density:config.density,showTimer:config.showTimer,
    foundCounts:Object.fromEntries(config.targets.map(id=>[id,0])),foundTotal:0,
    complete:false,paused:false,startedAt:Date.now(),pausedAt:null,pauseDuration:0,finishedAt:null};
  setScene();renderBoard();renderSession();updateToolbar();
  $('#introOverlay').classList.add('hidden');
  $('#finishOverlay').classList.add('hidden');
  $('#pauseOverlay').classList.add('hidden');
  setFeedback('找到與上方目標一樣的物品，就點一下！',false);
  sound('start');
}
function markFound(item,button){
  item.found=true;game.foundTotal++;game.foundCounts[item.id]++;
  button.classList.add('found');
  button.disabled=true;
  button.setAttribute('aria-label',`${objName(item.id)}，已找到`);
  sound('correct');renderSession();
  const remaining=game.total-game.foundTotal;
  if(remaining===0){
    game.complete=true;game.finishedAt=Date.now();
    $('#finishCopy').textContent=`成功找到 ${game.total} 個冬季物品，一起完成第 ${game.round} 回合！`;
    $('#finishOverlay').classList.remove('hidden');
    setFeedback('任務完成！大家一起成功找到所有物品。');
    sound('finish');
  }else{setFeedback(`找到了${objName(item.id)}！還有 ${remaining} 個，繼續找！`,true);}
  updateToolbar();
}
function onBoardClick(ev){
  if(!game||game.paused||game.complete)return;
  const button=ev.target.closest('.object-token');
  if(!button||button.disabled)return;
  const item=game.items.find(it=>it.uid===button.dataset.item);
  if(!item)return;
  if(item.target){markFound(item,button);}
  else{
    button.classList.remove('wrong');void button.offsetWidth;button.classList.add('wrong');
    setFeedback('這個不是本回合要找的圖案。看看上方的任務圖片，再試試！',true);
    sound('wrong');
  }
}
function hint(){
  if(!game||game.complete||game.paused)return;
  const candidates=game.items.filter(item=>item.target&&!item.found);
  const candidate=chooseRandom(candidates);
  if(!candidate)return;
  $$('.object-token').forEach(el=>el.classList.remove('hinted'));
  const el=$(`[data-item="${candidate.uid}"]`);
  if(el){el.classList.add('hinted');setTimeout(()=>el.classList.remove('hinted'),3900);}
  setFeedback(`找找發光的${objName(candidate.id)}，再點一下！`,true);
}
function togglePause(forceResume=false){
  if(!game||game.complete)return;
  if(forceResume||game.paused){
    game.paused=false;game.pauseDuration+=Date.now()-game.pausedAt;game.pausedAt=null;
    $('#pauseOverlay').classList.add('hidden');
  }else{
    game.paused=true;game.pausedAt=Date.now();
    $('#pauseOverlay').classList.remove('hidden');
    $$('.object-token').forEach(el=>el.classList.remove('hinted'));
  }
  updateToolbar();updateTimer();
}
function reshuffle(){
  if(!game||game.complete||game.paused)return;
  const remain=game.items.filter(item=>!item.found);
  const occupied=new Set(game.items.filter(item=>item.found).map(item=>item.slot));
  const available=shuffle(Array.from({length:40},(_,i)=>i).filter(slot=>!occupied.has(slot)));
  remain.forEach((item,i)=>setPosition(item,available[i]));
  renderBoard();
  setFeedback('物品已重新排列，找到的進度保留！',true);
}
function updateTimer(){
  if(!game||!game.showTimer)return;
  const stop=game.finishedAt||game.pausedAt||Date.now();
  const seconds=Math.max(0,Math.floor((stop-game.startedAt-game.pauseDuration)/1000));
  $('#timerValue').textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
}
function sound(kind){
  if(!config.sound)return;
  try{
    const Ctx=window.AudioContext||window.webkitAudioContext;
    if(!Ctx)return;
    if(!audioContext)audioContext=new Ctx();
    if(audioContext.state==='suspended')audioContext.resume();
    const frequency=kind==='correct'?740:kind==='finish'?880:kind==='wrong'?240:520;
    const duration=kind==='wrong'?.09:.15;
    const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();
    oscillator.type='sine';oscillator.frequency.value=frequency;
    gain.gain.setValueAtTime(.0001,audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.09,audioContext.currentTime+.016);
    gain.gain.exponentialRampToValueAtTime(.0001,audioContext.currentTime+duration);
    oscillator.connect(gain);gain.connect(audioContext.destination);
    oscillator.start();oscillator.stop(audioContext.currentTime+duration+.01);
  }catch(_e){/* 若瀏覽器限制音效，遊戲仍可使用 */}
}
async function toggleFullscreen(){
  const element=$('.game-panel');
  try{
    if(document.fullscreenElement){await document.exitFullscreen();}
    else if(element.requestFullscreen){await element.requestFullscreen();}
    else{setFeedback('此瀏覽器不支援全螢幕，可以按 F11 切換瀏覽器全螢幕。',true);}
  }catch(_e){setFeedback('無法啟動全螢幕，請改按瀏覽器的 F11。',true);}
}
function bindActions(){
  $$('.mode-btn').forEach(btn=>btn.addEventListener('click',()=>switchLevel({mode:btn.dataset.mode,level:config.level})));
  $$('.level-btn').forEach(btn=>btn.addEventListener('click',()=>switchLevel({level:Number(btn.dataset.level)})));
  $('#catalog').addEventListener('click',(e)=>{
    const btn=e.target.closest('[data-choice]');if(!btn)return;
    const id=btn.dataset.choice,lvl=currentLevel();
    if(config.targets.includes(id)){
      if(config.targets.length<=lvl.minKinds){setFeedback(`本等級至少需要 ${lvl.minKinds} 種目標，可以先選別種再取消。`,true);return;}
      config.targets=config.targets.filter(x=>x!==id);
    }else{
      if(config.targets.length>=lvl.maxKinds){
        // 單一種類等級：直接按另一張圖片即可換目標，無需先取消唯一選項。
        if(lvl.minKinds===1&&lvl.maxKinds===1){config.targets=[id];}
        else{setFeedback(`此等級最多選 ${lvl.maxKinds} 種，請先取消一個已選物品。`,true);return;}
      }else{config.targets.push(id);}
    }
    updateSettings();
  });
  $('#quickChoose').addEventListener('click',()=>{
    const lvl=currentLevel(),ids=shuffle(OBJECTS.map(o=>o.id));
    config.targets=ids.slice(0,lvl.defaultKinds);updateSettings();
    if(game)setFeedback('新的目標種類已選好，按「開始新回合」即可套用。',true);
  });
  $('#countChoices').addEventListener('click',(e)=>{const btn=e.target.closest('[data-total]');if(!btn)return;config.total=Number(btn.dataset.total);updateSettings();});
  $$('.density-btn').forEach(btn=>btn.addEventListener('click',()=>{config.density=btn.dataset.density;updateSettings();if(!game){setScene();}else setFeedback('畫面豐富度會在下一回合套用。',true);}));
  $$('.visual-btn').forEach(btn=>btn.addEventListener('click',()=>setVisualMode(btn.dataset.visual)));
  $('#visualQuickBtn').addEventListener('click',()=>setVisualMode(config.visual==='color'?'gray':'color'));
  $('#sceneSelect').addEventListener('change',(e)=>{config.scene=e.target.value;if(!game)setScene();else setFeedback('新場景會在下一回合套用。',true);});
  $('#soundToggle').addEventListener('change',e=>{config.sound=e.target.checked;});
  $('#timerToggle').addEventListener('change',e=>{config.showTimer=e.target.checked;if(!game)renderSession();else setFeedback('計時器顯示設定將於下一回合套用。',true);});
  $('#startBtn').addEventListener('click',startGame);
  $('#introStartBtn').addEventListener('click',startGame);
  $('#playAgainBtn').addEventListener('click',startGame);
  $('#boardObjects').addEventListener('click',onBoardClick);
  $('#hintBtn').addEventListener('click',hint);
  $('#pauseBtn').addEventListener('click',()=>togglePause());
  $('#resumeBtn').addEventListener('click',()=>togglePause(true));
  $('#reshuffleBtn').addEventListener('click',reshuffle);
  $('#fullscreenBtn').addEventListener('click',toggleFullscreen);
  $('#fullscreenTop').addEventListener('click',toggleFullscreen);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&game?.paused&&!document.fullscreenElement)togglePause(true);
  });
}

bindActions();
updateSettings();
setVisualMode(config.visual);
setScene();
setInterval(updateTimer,1000);
