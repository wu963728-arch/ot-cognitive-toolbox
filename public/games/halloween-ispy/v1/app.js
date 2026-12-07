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

// Extra Halloween objects requested in the worksheet-style scenes.
ITEMS.candycorn = {name:'糖果玉米',art:`<path d="M51 9Q60 10 66 25L85 79Q88 88 77 91H23Q12 88 16 79L35 25Q41 10 51 9Z" fill="#ffd96b" stroke="#785365" stroke-width="3"/><path d="M37 24Q48 12 63 24l8 22H29Z" fill="#fff7e8"/><path d="M29 46h42l9 25H20Z" fill="#f3a34e"/><path d="M20 71h60l3 10q2 9-9 9H26Q16 89 18 82Z" fill="#ffd96b"/><path d="M51 9Q60 10 66 25L85 79Q88 88 77 91H23Q12 88 16 79L35 25Q41 10 51 9Z" fill="none" stroke="#785365" stroke-width="3"/>`};
ITEMS.lollipop = {name:'棒棒糖',art:`<path d="M58 60 30 91" stroke="#a77b52" stroke-width="8" stroke-linecap="round"/><circle cx="59" cy="41" r="31" fill="#f4a0c0" stroke="#89516c" stroke-width="3"/><path d="M59 13q25 0 25 25-2 19-20 23-16 2-21-12-6-16 8-25 11-6 20 1 6 6 1 14-3 6-10 3" fill="none" stroke="#fff2c8" stroke-width="10" stroke-linecap="round"/><path d="M59 13q25 0 25 25-2 19-20 23-16 2-21-12-6-16 8-25 11-6 20 1 6 6 1 14-3 6-10 3" fill="none" stroke="#c45c88" stroke-width="3" stroke-linecap="round"/>`};

// Separate monochrome illustrations (not a grayscale conversion): all are original SVG line drawings.
const INK = {
  pumpkin:`<path d="M51 19q-2-9 9-11M47 19q-8-9-15-4l-4 8"/><path d="M50 23C18 4 4 31 14 62c7 25 23 29 36 26 15 4 37-5 37-31C89 28 73 13 50 23Z"/><path d="M43 24C24 30 24 77 43 87M56 23C75 31 75 75 57 87"/><path d="m25 49 11-13 9 14Zm30 0 10-13 10 14Z" class="dark"/><path d="m46 60 5-9 6 9Z" class="dark"/><path d="M28 66l10 5 6-6 7 7 8-7 6 6 9-5q-21 30-46 0Z" class="dark"/>`,
  ghost:`<path d="M23 83 22 45Q20 14 50 13Q79 14 80 46l-1 37-13-9-13 10-12-10-11 10Z"/><ellipse cx="41" cy="46" rx="5" ry="8" class="dark"/><ellipse cx="60" cy="46" rx="5" ry="8" class="dark"/><ellipse cx="50" cy="66" rx="5" ry="7" class="dark"/><path d="M27 34q5-12 14-13"/>`,
  bat:`<path d="M50 45 38 31l-5 11Q18 23 6 27q14 12 4 22 16-10 18 17 13-12 22-5 14-7 22 5 2-27 18-17-10-10 4-22-12-4-27 15l-5-11Z"/><path d="m39 42 2-16 9 9 9-9 2 16"/><ellipse cx="50" cy="52" rx="12" ry="19"/><circle cx="44" cy="48" r="3.2" class="dark"/><circle cx="56" cy="48" r="3.2" class="dark"/><path d="m45 61 5 4 5-4"/>`,
  spider:`<path d="M37 48 21 37 10 42M36 57 18 54 5 63M39 68 27 80 20 86M63 48 79 37 90 42M64 57 82 54 95 63M61 68 73 80 80 86M40 40 28 24 16 22M60 40 72 24 84 22"/><ellipse cx="50" cy="61" rx="22" ry="24"/><circle cx="50" cy="35" r="14"/><circle cx="44" cy="34" r="3.5" class="dark"/><circle cx="56" cy="34" r="3.5" class="dark"/><path d="M46 41q4 4 8 0"/>`,
  hat:`<path d="M47 12 18 72q32 17 65-1L55 12q-7 7-15 8Z"/><path d="M28 58q21 10 43 1L79 73q-27 12-61 0Z"/><rect x="42" y="61" width="17" height="11" rx="1"/><rect x="48" y="64" width="6" height="5"/><ellipse cx="50" cy="80" rx="42" ry="9"/><path d="m56 30 2 4 5 1-4 4 1 5-4-3-5 2 1-5-3-3 5-1Z"/>`,
  mummy:`<rect x="29" y="10" width="42" height="80" rx="21"/><path d="m30 25 41 14M29 38l42 14M30 58l41 12M30 75l39 11M35 15l35 14M30 50 70 18M30 68l41-31M34 85l37-31"/><rect x="34" y="36" width="33" height="17" rx="8"/><ellipse cx="43" cy="44" rx="3.5" ry="5" class="dark"/><ellipse cx="57" cy="44" rx="3.5" ry="5" class="dark"/>`,
  candy:`<path d="m25 39-18-9 5 18-6 17 21-8ZM75 39l18-9-5 18 6 17-21-8Z"/><rect x="24" y="32" width="52" height="35" rx="16"/><path d="m39 34 13 31m-4-30 13 29M22 49h55"/>`,
  cat:`<path d="M72 74Q95 72 87 49"/><path d="M27 62Q20 76 32 88h38q10-12 4-27"/><path d="M25 36 22 13 41 25q8-5 18 0l19-12-2 23Q82 66 50 66T25 36Z"/><path d="m27 20 10 11m35-11L62 31"/><ellipse cx="40" cy="45" rx="5" ry="7"/><ellipse cx="60" cy="45" rx="5" ry="7"/><path d="m47 55 3 3 3-3Z" class="dark"/><path d="m50 58-5 5m5-5 5 5M32 55 14 51m19 10-19 2m53-8 19-4m-19 10 19 2M40 85v5m20-5v5"/>`,
  skull:`<path d="M50 12C25 12 15 29 15 48q1 18 16 23v14q19 9 38 0V71q16-5 16-23Q85 12 50 12Z"/><ellipse cx="36" cy="47" rx="11" ry="13" class="dark"/><ellipse cx="64" cy="47" rx="11" ry="13" class="dark"/><path d="m50 59-7 10h14Z" class="dark"/><path d="M34 81h32m-22-7v15m13-15v15"/>`,
  cauldron:`<circle cx="42" cy="22" r="7"/><circle cx="62" cy="12" r="4"/><circle cx="57" cy="27" r="4"/><path d="M20 49q-8-23 7-23M80 49q8-23-7-23M22 49v13q0 25 28 25t28-25V49M36 85l-4 7m32-7 4 7"/><ellipse cx="50" cy="47" rx="34" ry="11"/><path d="M30 46q10-9 19 0t20 0"/>`,
  broom:`<path d="M71 12 44 67"/><path d="m42 58-23 25q19 10 37-1l1-18Z"/><path d="m28 79 16-20M38 84l10-23M47 83l4-19m-16-3 22 8"/>`,
  potion:`<path d="M42 18v25L28 62q-9 14 6 24h32q15-10 6-24L58 43V18"/><rect x="38" y="9" width="24" height="12" rx="4"/><path d="M29 62q21 9 42 0M34 86l9-17 6 11 11-13 7 19"/><circle cx="41" cy="73" r="5"/><circle cx="58" cy="78" r="3"/>`,
  candycorn:`<path d="M50 9Q60 10 67 28l18 52q3 10-10 11H25Q12 89 15 80l18-52Q40 10 50 9Z"/><path d="M37 27q13 7 27 0M28 48h44M19 72h62"/>`,
  lollipop:`<path d="M54 61 29 92"/><circle cx="58" cy="40" r="30"/><path d="M58 13q24 0 24 24-1 18-19 22-15 2-20-12-5-15 8-23 11-6 19 1 6 6 1 13-4 7-10 3"/>`
};
const PRESETS = {
  quantity: [
    {types:[1,2],counts:[6,7,8],details:'1–2 種目標 · 找 6–8 個',desc:'從少量的目標種類開始，逐步建立視覺掃描能力。'},
    {types:[2,3],counts:[8],details:'2–3 種目標 · 找 8 個',desc:'練習在背景中同時搜尋 2–3 種物品。'},
    {types:[2,3],counts:[10],details:'2–3 種目標 · 找 10 個',desc:'增加搜尋數量，持續維持注意力。'}
  ],
  variety: [
    {types:[1,1],counts:[6,7,8],details:'1 種目標 · 找 6–8 個',desc:'先鎖定單一形狀，專注圖形／背景區辨。'},
    {types:[2,3],counts:[8],details:'2–3 種目標 · 找 8 個',desc:'需要在不同目標類型之間切換注意力。'},
    {types:[4,5],counts:[10],details:'4–5 種目標 · 找 10 個',desc:'同時追蹤 4–5 種目標，加強視覺工作記憶。'}
  ]
};
const SCENES = [
  {id:'doodle',name:'萬聖尋寶圖',emoji:'🕸️',sub:'像尋寶學習單'},
  {id:'castle',name:'鬼屋庭院',emoji:'🏰',sub:'城堡、柵欄和墓碑'},
  {id:'forest',name:'魔法森林',emoji:'🌳',sub:'樹枝、藤蔓和花草'},
  {id:'workshop',name:'巫師工作室',emoji:'🔮',sub:'書櫃、瓶罐和掛飾'},
  {id:'market',name:'糖果小鎮',emoji:'🍬',sub:'店舖、旗幟和街景'},
  {id:'clean',name:'整齊圖卡',emoji:'▦',sub:'適合降低圖地干擾'}
];
const DISTRACTORS={low:[9,11,13],standard:[15,20,25],high:[23,29,35]};
const DEFAULTS={mode:'quantity',level:1,types:1,count:6,distractors:'standard',scene:'doodle',drawing:'ink',selectionMode:'random',selected:[],showNames:false,showTimer:false,sound:false};
const STORAGE_KEY='halloween-ispy-v2-settings';
const $=id=>document.getElementById(id);
const itemIds=Object.keys(ITEMS);
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let config=loadSettings(),round=null,gamePhase='idle',idCounter=0,audioContext=null,zoom=100;
function iconSvg(id,cls=''){return `<svg class="icon-svg ${cls}" width="100" height="100" viewBox="0 0 100 100" aria-hidden="true">${ITEMS[id].art}</svg>`;}
function inkSvg(id){return `<svg class="icon-svg ink-art" width="100" height="100" viewBox="0 0 100 100" aria-hidden="true"><g class="ink-figure">${INK[id]}</g></svg>`;}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function shuffle(array,rand=Math.random){const a=[...array];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function loadSettings(){try{const v=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');if(!v||typeof v!=='object')return {...DEFAULTS};const s={...DEFAULTS,...v};if(!PRESETS[s.mode])s.mode='quantity';if(![1,2,3].includes(s.level))s.level=1;const p=PRESETS[s.mode][s.level-1];if(!Number.isInteger(s.types)||s.types<p.types[0]||s.types>p.types[1])s.types=p.types[0];if(!p.counts.includes(s.count))s.count=p.counts[0];if(!DISTRACTORS[s.distractors])s.distractors='standard';if(!SCENES.some(x=>x.id===s.scene))s.scene='doodle';if(!['ink','color'].includes(s.drawing))s.drawing='ink';if(!['manual','random'].includes(s.selectionMode))s.selectionMode='random';s.selected=Array.isArray(s.selected)?[...new Set(s.selected.filter(x=>itemIds.includes(x)))].slice(0,s.types):[];for(const k of ['showNames','showTimer','sound'])s[k]=!!s[k];return s;}catch{return {...DEFAULTS};}}
function saveSettings(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(config));}catch{}}
function getPreset(){return PRESETS[config.mode][config.level-1];}
function renderSettings(){const p=getPreset();document.querySelectorAll('[data-mode]').forEach(b=>{const sel=b.dataset.mode===config.mode;b.classList.toggle('is-selected',sel);b.setAttribute('aria-pressed',String(sel));});
  $('levelList').innerHTML=PRESETS[config.mode].map((x,i)=>`<button type="button" class="level-option ${i+1===config.level?'is-selected':''}" data-level="${i+1}" aria-pressed="${i+1===config.level}"><span class="level-symbol">LV ${i+1}</span><span class="level-copy"><strong>分級 ${i+1}</strong><small>${x.details}</small></span><span class="level-radio" aria-hidden="true"></span></button>`).join('');
  $('levelDescription').textContent=p.desc;
  $('scenePicker').innerHTML=SCENES.map(s=>`<button type="button" class="scene-choice ${config.scene===s.id?'is-selected':''}" aria-pressed="${config.scene===s.id}" data-scene="${s.id}"><span class="scene-emoji">${s.emoji}</span><span class="scene-label"><strong>${s.name}</strong><small>${s.sub}</small></span></button>`).join('');
  $('drawingSelect').value=config.drawing;
  $('typesSelect').innerHTML=Array.from({length:p.types[1]-p.types[0]+1},(_,i)=>`<option value="${p.types[0]+i}">${p.types[0]+i} 種物品</option>`).join('');$('typesSelect').value=String(config.types);
  $('countSelect').innerHTML=p.counts.map(n=>`<option value="${n}">${n} 個物品</option>`).join('');$('countSelect').value=String(config.count);
  $('distractorsSelect').value=config.distractors;
  for(const [k,id] of [['showNames','showNamesCheck'],['showTimer','showTimerCheck'],['sound','soundCheck']])$(id).checked=config[k];
  for(const [key,id] of [['random','randomBtn'],['manual','manualBtn']]){const a=config.selectionMode===key;$(id).classList.toggle('is-selected',a);$(id).setAttribute('aria-pressed',String(a));}
  $('manualBox').hidden=config.selectionMode!=='manual';if(config.selectionMode==='manual'){const n=config.selected.length;$('manualInstruction').textContent=`請選 ${config.types} 種物品，目前選了 ${n} 種。`;$('iconPicker').innerHTML=Object.entries(ITEMS).map(([id,item])=>{const active=config.selected.includes(id),disabled=!active&&n>=config.types;return `<button type="button" class="pick-item ${active?'is-selected':''}" data-pick="${id}" aria-pressed="${active}" ${disabled?'disabled':''}>${iconSvg(id)}<span>${item.name}</span></button>`;}).join('');}
  const valid=config.selectionMode==='random'||config.selected.length===config.types;$('startBtn').disabled=!valid;$('startBtnText').textContent=gamePhase==='idle'?'開始遊戲':'套用設定・新一局';$('startHint').textContent=valid?'可個別或團體操作；不計排名、不限完成時間。':`還需選擇 ${config.types-config.selected.length} 種物品。`;saveSettings();}
function visualArt(id){return config.drawing==='ink'?inkSvg(id):iconSvg(id);}
// Hand-drawn vector scenery, independent of the interactive foreground objects.
function web(x,y,scale=1){let l='';for(let r=24;r<=116;r+=23)l+=`<path d="M${-r} 0 Q${-r*.75} ${r*.7} 0 ${r} Q${r*.85} ${r*.7} ${r} 0"/>`;for(let a=0;a<=90;a+=15){const rad=a*Math.PI/180;l+=`<path d="M0 0L${Math.cos(rad)*126} ${Math.sin(rad)*126}"/>`;}return `<g class="scenery-stroke web-ink" transform="translate(${x} ${y}) scale(${scale})">${l}</g>`;}
function star(x,y,r=9){const pts=Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*.47:r;return `${(x+Math.cos(a)*k).toFixed(1)},${(y+Math.sin(a)*k).toFixed(1)}`;}).join(' ');return `<polygon class="decoration" points="${pts}"/>`;}
function tree(x,y,s=1){return `<g class="scenery-stroke" transform="translate(${x} ${y}) scale(${s})"><path d="M0 0Q-22-47-18-107Q-9-146-23-190M0 0Q19-58 18-118Q16-161 41-205M-13-85Q-46-111-53-146M14-127Q52-132 63-171M-20-154Q-58-161-75-190M27-165Q15-194 18-226M-51-135l-7-38M50-151l28-20"/><path d="M-16-15Q-26-20-38-15M16-17q18-6 33-1"/></g>`;}
function mansion(x,y,s=1){return `<g class="scenery-stroke mansion" transform="translate(${x} ${y}) scale(${s})"><path class="scene-lightfill" d="M-145 0v-153l42-36 40 36v-82l63-60 65 60v82l40-36 41 36V0Z"/><path d="m-152-154 49-47 47 47m-14-82L0-311l75 75m-6 81 36-47 48 47"/><path d="M-23 0v-68q22-39 46 0V0M-8-153v-37q8-21 18 0v37"/><path d="M-117-120v48h29v-48Zm208 0v48h29v-48ZM-50-120v49h25v-49Zm74 0v49h25v-49Z"/><path d="M-117-96h29m-15-24v48M91-96h29m-14-24v48M-50-95h25m-13-25v49M24-95h25m-12-25v49"/><path d="M-144 0h289M-60-179h35m-18-19v36m59-37h34m-17-17v38"/><circle cx="-5" cy="-35" r="3"/></g>`;}
function fence(x,y,width=210){let a=`<path d="M0 -28h${width}M0 -10h${width}"/>`;for(let i=0;i<=width;i+=23)a+=`<path d="M${i} 0v-46l7-12 7 12v46"/>`;return `<g class="scenery-stroke" transform="translate(${x} ${y})">${a}</g>`;}
function grave(x,y,sc=1){return `<g class="scenery-stroke" transform="translate(${x} ${y}) scale(${sc})"><path class="scene-lightfill" d="M-25 0v-47q2-28 25-28t25 28V0Z"/><path d="M-13-42h26m-13-14v29"/></g>`;}
function moon(x,y,s=1){return `<g class="scenery-stroke" transform="translate(${x} ${y}) scale(${s})"><path d="M8-54Q-33-33-17 10Q3 58 52 30Q4 28-3 1Q-15-29 8-54Z"/></g>`;}
function flower(x,y,s=1){let a='';for(let i=0;i<6;i++){a+=`<ellipse cx="0" cy="-8" rx="5" ry="9" transform="rotate(${i*60})"/>`;}return `<g class="decoration" transform="translate(${x} ${y}) scale(${s})">${a}<circle r="5"/></g>`;}
function bottle(x,y,s=1){return `<g class="scenery-stroke" transform="translate(${x} ${y}) scale(${s})"><path class="scene-lightfill" d="M-9-40v17l-14 14q-11 21 9 27h28q20-6 9-27L9-23v-17Z"/><path d="M-12-40h24m-30 34q19 8 36 0"/><circle cx="-2" cy="4" r="4"/></g>`;}
function mushroom(x,y,s=1){return `<g class="scenery-stroke" transform="translate(${x} ${y}) scale(${s})"><path class="scene-lightfill" d="M-24-26q24-47 48 0Z"/><path d="M-9-27v27h18v-27M-14-31h5M5-39h6"/></g>`;}
function scenery(scene){switch(scene){
 case 'doodle':return `${web(4,3,1.28)}${web(993,7,-1.22)}${moon(871,110,.75)}${mansion(525,518,1.02)}${tree(100,627,1.45)}${tree(906,635,1.32)}${fence(150,561,170)}${fence(702,561,175)}<g class="scenery-stroke"><path d="M469 518Q410 580 481 637Q523 664 470 724M562 518Q635 590 550 651Q518 683 565 720"/><path d="M0 670q220-55 340-7m345 2q185-56 315 10"/></g>`;
 case 'castle':return `${moon(150,132,1.3)}${web(998,2,-.9)}${mansion(515,480,1.29)}${fence(30,597,300)}${fence(667,597,305)}${grave(165,641,1.22)}${grave(246,674,.75)}${grave(765,639,1.05)}${grave(857,668,.8)}<g class="scenery-stroke"><path d="M0 560q85-80 166-32m680-8q65-52 155 20M0 707q160-80 290-6m380-2q150-83 330-3"/><path d="M45 130q50-26 103-2m613-46q47-21 98 7"/></g>`;
 case 'forest':return `${tree(85,692,1.95)}${tree(907,693,1.94)}${tree(320,510,1.1)}${tree(745,492,1.07)}${web(0,1,.87)}${web(999,1,-.86)}${mushroom(151,660,1.5)}${mushroom(851,667,1.9)}${mushroom(551,651,1.18)}<g class="scenery-stroke"><path d="M0 586Q140 460 283 589T570 583T1000 572M0 695q175-82 336 0t350 0t314-10M210 0q35 102 118 100t145 92M752 0q-51 94-130 105t-81 110"/><path d="M395 707q-15-50 0-109m50 104q-10-58 9-110M629 707q-5-65 9-110"/></g>`;
 case 'workshop':return `<g class="scenery-stroke"><path d="M0 190h1000M0 480h1000M0 690h1000M0 0v720m1000-720v720"/><path d="M34 205H968M34 462H968M32 680H969M35 205V680m930-475v475"/><path class="scene-lightfill" d="M345 65h310v290H345Z"/><path d="M345 186h310M498 65v290M365 85l109 85m-109 0L474 85m50 0 111 85m-111 0 111-85"/><path d="M67 267h230m-230 0v-143h230v143m-217-15v-89m26 89v-72m24 72v-90m25 90v-74m27 74v-78m30 78v-100m25 100v-80m27 80v-75"/><path d="M700 267h228m-228 0V123h228v144m-211-15v-90m26 90v-85m26 85v-72m28 72v-88m27 88v-75m28 75v-100"/><path d="M120 475h760M0 555h1000M0 605h1000M0 655h1000"/></g>${bottle(122,374,1.4)}${bottle(872,361,1.65)}${bottle(708,373,1.1)}${bottle(257,375,1.1)}${web(0,0,.56)}${web(1000,0,-.53)}<g class="scenery-stroke"><path d="M350 18q140 50 300 0M110 22v67m780-67v67"/><circle cx="110" cy="102" r="14"/><circle cx="890" cy="102" r="14"/></g>`;
 case 'market':return `${moon(827,97,.95)}<g class="scenery-stroke"><path d="M0 0h1000M0 547h1000M0 675h1000M45 675v-350h220v350M745 675v-350h218v350"/><path class="scene-lightfill" d="M29 323 64 252h185l32 71ZM724 323l32-71h185l35 71Z"/><path d="M42 326v52q25 24 50 0 25 24 50 0 25 24 50 0 25 24 51 0 16-1 28-20v-34M731 327v50q22 23 46 0 23 23 46 0 23 23 46 0 25 23 51 0 23 22 44-14v-36"/><path d="M68 425h175v114H68Zm700 0h170v114H768ZM119 425v114m704-114v114M44 590h220m480 0h216"/><path d="M0 127Q260 176 500 126T1000 127"/></g><g class="scenery-stroke">${Array.from({length:22},(_,i)=>{let x=i*47+4,y=132+Math.sin(i*.5)*10;return `<path d="M${x} ${y}l23 44 22-44"/>`;}).join('')}</g>${fence(307,640,391)}<g class="scenery-stroke"><path d="M370 275V132m260 143V132M305 291q194-83 388 0M0 710q160-58 320-2m350 1q171-60 330 0"/></g>`;
 default:return `<rect x="0" y="0" width="1000" height="720" fill="var(--paper)"/>`;
}}
function decorations(rand,n,scene){if(scene==='clean')return '';let out='';for(let i=0;i<n;i++){let x=Math.round(rand()*1000),y=Math.round(rand()*720),r=2+Math.round(rand()*10),k=Math.floor(rand()*9);if(k===0)out+=star(x,y,r);else if(k===1)out+=`<circle class="decoration" cx="${x}" cy="${y}" r="${r*.65}"/>`;else if(k===2)out+=`<g class="decoration"><path d="M${x-r} ${y}h${r*2}M${x} ${y-r}v${r*2}"/></g>`;else if(k===3)out+=`<path class="decoration" d="M${x-r} ${y-r/2}q${r} ${-r} ${2*r} 0"/>`;else if(k===4)out+=`<path class="decoration" d="M${x-r} ${y}q${r/2} ${-r} ${r} 0t${r} 0"/>`;else if(k===5)out+=`<circle class="decoration" cx="${x}" cy="${y}" r="${r/4}"/>`;else if(k===6)out+=`<path class="decoration" d="M${x} ${y}l${r/2} -${r} ${r/2} ${r} -${r} 0"/>`;else if(k===7)out+=`<path class="decoration" d="M${x-r} ${y-r}q${r*2} 0 ${r} ${r*1.7}q${-r} ${r} ${-r/2} -${r/2}"/>`;else out+=flower(x,y,rand()*.5+.45);}return `<g class="scatter-decoration">${out}</g>`;}
function pointLayout(count,scene,rand){let out=[];
 if(scene==='clean'){const cols=count<=12?4:count<=23?5:count<=35?6:7;const rows=Math.ceil(count/cols);const w=Math.min(122,900/cols),h=Math.min(111,630/rows),startX=(1000-cols*w)/2+w/2,startY=(720-rows*h)/2+h/2;for(let i=0;i<count;i++)out.push({x:startX+(i%cols)*w,y:startY+Math.floor(i/cols)*h,scale:.87,angle:0,card:{w:w-9,h:h-9}});return out;}
 const spaces=[];for(let row=0;row<6;row++)for(let col=0;col<9;col++)spaces.push({x:62+col*108,y:69+row*116});
 for(const pt of shuffle(spaces,rand).slice(0,count)){let x=pt.x,y=pt.y,scale=.73+rand()*.25,angle=(rand()-.5)*25;for(let tryNo=0;tryNo<25;tryNo++){const px=pt.x+(rand()-.5)*39,py=pt.y+(rand()-.5)*36;if(out.every(o=>Math.hypot(px-o.x,py-o.y)>58*(o.scale+scale))){x=px;y=py;break;}if(tryNo===24){x=px;y=py;}}out.push({x,y,scale,angle});}
 return out;
}
function renderBoard(){if(!round)return;const rand=rng(round.seed);const ink=round.drawing==='ink',scene=round.scene;const decorCount=scene==='clean'?0:({low:78,standard:130,high:200})[round.distraction];
 const pal=ink?'--paper:#fffcf6;--scene-ink:#24242c;--scene-fill:#fffefa;--scene-soft:#f4f0e9;--ornament:#62606a':({doodle:'--paper:#fff6e8;--scene-ink:#6d5b75;--scene-fill:#fff1d8;--scene-soft:#f6deca;--ornament:#9b8192',castle:'--paper:#eae6fb;--scene-ink:#6c5a89;--scene-fill:#f7f1ff;--scene-soft:#d7cbe8;--ornament:#a08cae',forest:'--paper:#e6f4e8;--scene-ink:#607c6c;--scene-fill:#effbf0;--scene-soft:#c5e5cf;--ornament:#94b09a',workshop:'--paper:#f9ebe1;--scene-ink:#8c665f;--scene-fill:#fff1e7;--scene-soft:#e5c4af;--ornament:#bc8d83',market:'--paper:#fff0e6;--scene-ink:#bb7978;--scene-fill:#fff8ec;--scene-soft:#f6d6c0;--ornament:#c99a7f',clean:'--paper:#fffbf4;--scene-ink:#93849a;--scene-fill:#fff;--scene-soft:#f7f0eb;--ornament:#9a8b8b'})[scene];
 const n=round.cells.length;const layout=pointLayout(n,scene,rand);const front=round.cells.map((cell,i)=>{const p=layout[i];cell.x=p.x;cell.y=p.y;cell.scale=p.scale;const card=scene==='clean'?`<rect class="object-card" x="-6" y="-5" width="112" height="109" rx="15"/>`:'';const label=config.showNames?`<g class="svg-name"><rect x="-12" y="90" width="124" height="23" rx="8"/><text x="50" y="106" text-anchor="middle">${ITEMS[cell.type].name}</text></g>`:'';
 const illustration=round.drawing==='ink'?inkSvg(cell.type):iconSvg(cell.type);
 return `<g role="button" tabindex="0" data-cell="${cell.id}" aria-label="${ITEMS[cell.type].name}${cell.found?'，已找到':''}" class="find-object ${cell.found?'is-found':''}" transform="translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${p.angle.toFixed(1)}) scale(${p.scale.toFixed(3)}) translate(-50 -50)"><rect class="object-hitbox" x="-4" y="-4" width="108" height="108" rx="17"/>${card}<g class="object-illustration">${illustration}</g>${label}<circle class="hint-ring" cx="50" cy="50" r="57"/><g class="found-marker"><circle cx="87" cy="11" r="17"/><path d="m79 11 6 6 12-13"/></g></g>`;}).join('');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" class="search-scene ${ink?'is-ink':'is-color'} scene-${scene}" style="${pal}" viewBox="0 0 1000 720" role="group" aria-label="${SCENES.find(s=>s.id===scene).name}，找出畫面中的指定物品"><title>萬聖節 I SPY 搜尋圖</title><rect x="0" y="0" width="1000" height="720" fill="var(--paper)"/>${scene==='clean'?'':`<g class="scene-background">${scenery(scene)}</g>${decorations(rand,decorCount,scene)}`}<g class="scene-foreground">${front}</g><rect x="5" y="5" width="990" height="710" rx="18" class="scene-border" pointer-events="none"/></svg>`;
 $('gameBoard').innerHTML=svg;
}
function randomId(){return 'item-'+(++idCounter);}
function beginGame(){if(config.selectionMode==='manual'&&config.selected.length!==config.types)return;if($('resultDialog').open)$('resultDialog').close();const rand=rng((Math.random()*0xffffffff)>>>0),p=getPreset(),chosen=config.selectionMode==='manual'?[...config.selected]:shuffle(itemIds,rand).slice(0,config.types),targets=[],wrong=itemIds.filter(t=>!chosen.includes(t));for(let i=0;i<config.count;i++)targets.push(chosen[i%chosen.length]);const distractorCount=DISTRACTORS[config.distractors][config.level-1];const others=shuffle(wrong,rand),distractors=Array.from({length:distractorCount},(_,i)=>others[i%others.length]);const cells=shuffle([...targets.map(type=>({id:randomId(),type,isTarget:true,found:false})),...distractors.map(type=>({id:randomId(),type,isTarget:false,found:false}))],rand);
 round={mode:config.mode,level:config.level,types:chosen,goal:config.count,scene:config.scene,drawing:config.drawing,distraction:config.distractors,distractorCount,cells,found:0,misses:0,hints:0,startedAt:Date.now(),pausedAt:null,pausedMs:0,finishedAt:null,showTimer:config.showTimer,createdAt:new Date(),seed:(Math.random()*0xffffffff)>>>0,totals:Object.fromEntries(chosen.map(t=>[t,targets.filter(x=>x===t).length])),foundByType:Object.fromEntries(chosen.map(t=>[t,0]))};
 gamePhase='playing';$('emptyState').hidden=true;$('gameViewport').hidden=false;$('boardTools').hidden=false;$('targetsArea').hidden=false;$('statsRow').hidden=false;$('gameActions').hidden=false;$('gameTitle').textContent='I SPY！藏在畫面裡的物品在哪？';$('gameSubline').textContent='不是每個圖案都要點：請只找上方任務卡指定的物品。';$('levelIndicator').textContent=`${config.mode==='quantity'?'數量':'種類'}分級 ${config.level} · ${SCENES.find(s=>s.id===config.scene).name}`;
 zoom=100;updateZoom();renderBoard();renderTargets();renderStats();renderControls();renderSettings();setFeedback('仔細看任務卡，找到一個就點一下。圖案位置每局都不同。');$('gameViewport').scrollTo({left:0,top:0});if(window.matchMedia('(max-width:880px)').matches){document.querySelector('.game-panel').scrollIntoView({behavior:'instant',block:'start'});}}
function renderTargets(){if(!round)return;$('targetList').innerHTML=round.types.map(t=>`<div class="target-chip ${round.foundByType[t]===round.totals[t]?'completed':''}">${round.drawing==='ink'?inkSvg(t):iconSvg(t)}<span class="target-copy"><strong>${ITEMS[t].name}</strong><small>已找到 ${round.foundByType[t]} / ${round.totals[t]}</small></span></div>`).join('');}
function elapsedSeconds(){if(!round)return 0;const e=round.finishedAt??Date.now();return Math.max(0,Math.floor((e-round.startedAt-round.pausedMs-(round.pausedAt?e-round.pausedAt:0))/1000));}
function timeFmt(s){return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
function renderStats(){if(!round)return;$('progressText').textContent=`${round.found} / ${round.goal}`;$('progressBar').setAttribute('aria-valuemax',String(round.goal));$('progressBar').setAttribute('aria-valuenow',String(round.found));$('progressFill').style.width=`${round.found/round.goal*100}%`;$('mistakesText').textContent=String(round.misses);$('timerText').textContent=timeFmt(elapsedSeconds());$('timerStat').hidden=!round.showTimer;}
function renderControls(){$('pauseLayer').hidden=gamePhase!=='paused';$('hintBtn').disabled=gamePhase!=='playing';$('pauseBtn').disabled=gamePhase==='finished';$('pauseBtn').textContent=gamePhase==='paused'?'▶ 繼續':'⏸ 暫停';}
function setFeedback(message,tone=''){$('feedbackText').textContent=message;$('feedbackText').className='feedback-line'+(tone?' is-'+tone:'');$('screenReaderAnnounce').textContent=message;}
function playTone(correct){if(!config.sound)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!audioContext)audioContext=new C();if(audioContext.state==='suspended')audioContext.resume();const a=audioContext.createOscillator(),b=audioContext.createGain(),t=audioContext.currentTime;a.type='sine';a.frequency.setValueAtTime(correct?530:300,t);if(correct)a.frequency.linearRampToValueAtTime(690,t+.12);b.gain.setValueAtTime(.0001,t);b.gain.exponentialRampToValueAtTime(.027,t+.012);b.gain.exponentialRampToValueAtTime(.0001,t+.18);a.connect(b).connect(audioContext.destination);a.start(t);a.stop(t+.18);}catch{}}
function onObjectClick(event){const el=event.target.closest('[data-cell]');if(!el||!round||gamePhase!=='playing')return;const cell=round.cells.find(c=>c.id===el.dataset.cell);if(!cell||cell.found)return;if(cell.isTarget){cell.found=true;round.found++;round.foundByType[cell.type]++;el.classList.remove('is-hinted');el.classList.add('is-found');el.setAttribute('aria-label',`${ITEMS[cell.type].name}，已找到`);el.removeAttribute('tabindex');round.cells.forEach(c=>{if(c.id!==cell.id)$('gameBoard').querySelector(`[data-cell="${c.id}"]`)?.classList.remove('is-hinted');});playTone(true);renderTargets();renderStats();if(round.found>=round.goal)finishGame();else setFeedback(`找到了！${ITEMS[cell.type].name}。還差 ${round.goal-round.found} 個。`,'correct');}else{round.misses++;renderStats();playTone(false);el.classList.add('is-wrong');setTimeout(()=>el.classList.remove('is-wrong'),650);setFeedback('這個圖案不是本局任務目標，再對照上面的圖片找找看。','wrong');}}
function showHint(){if(!round||gamePhase!=='playing')return;$('gameBoard').querySelectorAll('.is-hinted').forEach(e=>e.classList.remove('is-hinted'));const pool=round.cells.filter(c=>c.isTarget&&!c.found);if(!pool.length)return;const c=pool[Math.floor(Math.random()*pool.length)];round.hints++;const el=$('gameBoard').querySelector(`[data-cell="${c.id}"]`);if(el)el.classList.add('is-hinted');setFeedback(`橘色圈圈標出一個「${ITEMS[c.type].name}」。可縮放圖畫仔細看。`);}
function togglePause(){if(!round||!['playing','paused'].includes(gamePhase))return;if(gamePhase==='playing'){gamePhase='paused';round.pausedAt=Date.now();setFeedback('活動暫停中。');}else{gamePhase='playing';round.pausedMs+=Date.now()-round.pausedAt;round.pausedAt=null;setFeedback('繼續從畫面中找找看！');}renderControls();renderStats();}
function finishGame(){round.finishedAt=Date.now();gamePhase='finished';renderStats();renderControls();$('gameTitle').textContent='完成了！全部都找到了 🎉';$('gameSubline').textContent='這一局可以複製活動紀錄，或重新出題繼續練習。';setFeedback(`任務完成！一共找出 ${round.goal} 個指定物品。`,'correct');$('resultMetrics').innerHTML=`<div class="metric-item"><strong>${round.found}</strong><span>目標物品</span></div><div class="metric-item"><strong>${round.types.length}</strong><span>搜尋種類</span></div><div class="metric-item"><strong>${round.misses}</strong><span>誤按次數</span></div>`;$('resultDetails').textContent=`${round.mode==='quantity'?'數量':'種類'}分級 ${round.level} · ${SCENES.find(s=>s.id===round.scene).name} · ${round.drawing==='ink'?'黑白線稿':'柔和彩色'} · ${round.distractorCount} 個干擾物 · 提示 ${round.hints} 次`+(round.showTimer?` · 用時 ${timeFmt(elapsedSeconds())}`:'');$('copyStatus').textContent='';if(!$('resultDialog').open)$('resultDialog').showModal();}
function makeReport(){if(!round)return '';return ['【萬聖節 I SPY 視知覺訓練活動紀錄】',`日期：${round.createdAt.toLocaleString('zh-TW')}`,`模式：${round.mode==='quantity'?'數量分級':'種類分級'}，第 ${round.level} 級`,`搜尋場景：${SCENES.find(s=>s.id===round.scene).name}`,`圖像風格：${round.drawing==='ink'?'黑白線稿':'柔和彩色'}`,`目標物品：${round.types.map(t=>ITEMS[t].name+round.totals[t]+'個').join('、')}`,`目標總數：${round.goal} 個`,`干擾物：${round.distractorCount} 個，${{low:'少量',standard:'標準',high:'較多'}[round.distraction]}`,`實際找到：${round.found} 個`,`誤按：${round.misses} 次`,`提示：${round.hints} 次`,`時間：${timeFmt(elapsedSeconds())}`,`狀態：${round.found===round.goal?'完成':'進行中'}`].join('\n');}
async function copyReport(){const report=makeReport();if(!report)return;try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(report);else{const txt=document.createElement('textarea');txt.value=report;txt.style.position='fixed';txt.style.left='-9999px';document.body.appendChild(txt);txt.select();if(!document.execCommand('copy'))throw new Error('copy unsupported');txt.remove();}$('copyStatus').textContent='活動紀錄已複製，可以貼到紀錄表。';}catch{$('copyStatus').textContent='複製失敗，請使用支援剪貼簿的瀏覽器。';}}
function syncNames(){if(!round)return;renderBoard();}
function updateZoom(){if(!$('gameBoard'))return;$('gameBoard').style.width=zoom+'%';$('zoomText').textContent=zoom+'%';$('zoomOutBtn').disabled=zoom<=100;$('zoomInBtn').disabled=zoom>=220;}
function bindEvents(){$('modeTabs').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b)return;config.mode=b.dataset.mode;config.level=1;const p=getPreset();config.types=p.types[0];config.count=p.counts[0];config.selected=[];renderSettings();});$('levelList').addEventListener('click',e=>{const b=e.target.closest('[data-level]');if(!b)return;config.level=Number(b.dataset.level);const p=getPreset();config.types=p.types[0];config.count=p.counts[0];config.selected=[];renderSettings();});$('scenePicker').addEventListener('click',e=>{const b=e.target.closest('[data-scene]');if(!b)return;config.scene=b.dataset.scene;renderSettings();});$('drawingSelect').addEventListener('change',e=>{config.drawing=e.target.value;renderSettings();});$('typesSelect').addEventListener('change',e=>{config.types=Number(e.target.value);config.selected=config.selected.slice(0,config.types);renderSettings();});$('countSelect').addEventListener('change',e=>{config.count=Number(e.target.value);renderSettings();});$('distractorsSelect').addEventListener('change',e=>{config.distractors=e.target.value;renderSettings();});$('randomBtn').addEventListener('click',()=>{config.selectionMode='random';renderSettings();});$('manualBtn').addEventListener('click',()=>{config.selectionMode='manual';renderSettings();});$('iconPicker').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(!b)return;const id=b.dataset.pick;if(config.selected.includes(id))config.selected=config.selected.filter(x=>x!==id);else if(config.selected.length<config.types)config.selected.push(id);renderSettings();});for(const [k,id] of [['showNames','showNamesCheck'],['showTimer','showTimerCheck'],['sound','soundCheck']])$(id).addEventListener('change',e=>{config[k]=e.target.checked;renderSettings();if(k==='showNames')syncNames();});$('startBtn').addEventListener('click',beginGame);$('gameBoard').addEventListener('click',onObjectClick);$('gameBoard').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-cell]')){e.preventDefault();onObjectClick({target:e.target});}});$('hintBtn').addEventListener('click',showHint);$('pauseBtn').addEventListener('click',togglePause);$('resumeBtn').addEventListener('click',togglePause);$('replayBtn').addEventListener('click',beginGame);$('zoomOutBtn').addEventListener('click',()=>{zoom=Math.max(100,zoom-30);updateZoom();});$('zoomInBtn').addEventListener('click',()=>{zoom=Math.min(220,zoom+30);updateZoom();});$('helpBtn').addEventListener('click',()=>$('helpDialog').showModal());$('closeHelpBtn').addEventListener('click',()=>$('helpDialog').close());$('okayHelpBtn').addEventListener('click',()=>$('helpDialog').close());$('againBtn').addEventListener('click',beginGame);$('copyBtn').addEventListener('click',copyReport);$('closeResultBtn').addEventListener('click',()=>$('resultDialog').close());}
function init(){$('emptyArt').innerHTML=iconSvg('ghost');bindEvents();renderSettings();setInterval(()=>{if(gamePhase==='playing'&&round?.showTimer)renderStats();},1000);}
init();
