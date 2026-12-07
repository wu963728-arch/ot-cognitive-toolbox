/* 一起玩記憶｜三合一認知遊戲。原生 JS，無需外部 API / CDNs。 */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const escapeHTML = str => String(str).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const rand = n => Math.floor(Math.random()*n);
const shuffle = list => { const copy=[...list]; for(let i=copy.length-1;i>0;i--){const j=rand(i+1);[copy[i],copy[j]]=[copy[j],copy[i]];}return copy; };
const choices = (data) => Object.entries(data).map(([name,icon])=>({name, icon, key:name}));
const LIB = {
 daily:choices({'水杯':'🥛','雨傘':'☂️','時鐘':'⏰','鑰匙':'🔑','電話':'☎️','書本':'📚','鉛筆':'✏️','眼鏡':'👓','牙刷':'🪥','背包':'🎒','鞋子':'👟','帽子':'🧢','剪刀':'✂️','椅子':'🪑','燈泡':'💡','鏡子':'🪞','手電筒':'🔦','信封':'✉️','相機':'📷','手套':'🧤'}),
 food:choices({'蘋果':'🍎','香蕉':'🍌','橘子':'🍊','葡萄':'🍇','西瓜':'🍉','草莓':'🍓','桃子':'🍑','鳳梨':'🍍','胡蘿蔔':'🥕','玉米':'🌽','番茄':'🍅','麵包':'🍞','飯糰':'🍙','雞蛋':'🥚','飯':'🍚','餅乾':'🍪','蛋糕':'🍰','披薩':'🍕','櫻桃':'🍒','梨子':'🍐'}),
 nature:choices({'太陽':'☀️','月亮':'🌙','星星':'⭐','雲朵':'☁️','彩虹':'🌈','花朵':'🌷','樹木':'🌳','落葉':'🍁','蝴蝶':'🦋','小鳥':'🐦','小狗':'🐶','小貓':'🐱','兔子':'🐰','魚':'🐟','烏龜':'🐢','青蛙':'🐸','蜜蜂':'🐝','蝸牛':'🐌','海豚':'🐬','蘑菇':'🍄'}),
 mixed:choices({'蘋果':'🍎','雨傘':'☂️','太陽':'☀️','鑰匙':'🔑','腳踏車':'🚲','貓':'🐱','書本':'📚','彩虹':'🌈','香蕉':'🍌','眼鏡':'👓','花朵':'🌷','鐘':'⏰','杯子':'🥛','小狗':'🐶','鞋子':'👟','樹木':'🌳','蛋糕':'🍰','汽車':'🚗','燈泡':'💡','魚':'🐟'})
};
// 31 種獨立辨識符號，支援階數 p=2/3/5 的有限射影平面。
const SPOT_SYMBOLS = [
 ['🍎','蘋果'],['🐱','貓咪'],['🚗','汽車'],['☀️','太陽'],['🌷','花朵'],['🍌','香蕉'],['📚','書本'],
 ['🐢','烏龜'],['⭐','星星'],['✈️','飛機'],['🎈','氣球'],['🧢','帽子'],['🍉','西瓜'],['🎁','禮物'],
 ['🐻','小熊'],['🚲','腳踏車'],['🌈','彩虹'],['🪁','風箏'],['🥕','紅蘿蔔'],['👟','鞋子'],['🎸','吉他'],
 ['☂️','雨傘'],['🍇','葡萄'],['🔑','鑰匙'],['🌳','樹木'],['🦋','蝴蝶'],['🍪','餅乾'],['📷','相機'],
 ['🐟','魚'],['🍄','蘑菇'],['🎒','背包']
];
const BLOCK_COLORS = {red:'紅色',blue:'藍色',yellow:'黃色',green:'綠色',purple:'紫色',orange:'橘色'};
const BLOCK_KEYS = Object.keys(BLOCK_COLORS);
const SESSION_PLAN = [
 {start:0,end:8,label:'暖身示範',tag:'認識規則'}, {start:8,end:20,label:'找共同圖案',tag:'視覺搜尋'},
 {start:20,end:23,label:'短暫休息',tag:'伸展喝水'}, {start:23,end:38,label:'記憶翻翻牌',tag:'翻牌配對'},
 {start:38,end:42,label:'短暫休息',tag:'放鬆轉換'}, {start:42,end:54,label:'堆疊積木記憶',tag:'找出改變'},
 {start:54,end:60,label:'分享與結束',tag:'團體回饋'}
];
const settings = {
 spot(){return {order:+$('spotSize').value, total:+$('spotRounds').value};},
 memory(){const [rows,cols]=$('memorySize').value.split('x').map(Number);return {rows,cols,preview:+$('memoryPreview').value,mismatch:$('memoryMismatch').value,support:$('memorySupport').value,labels:$('memoryLabels').checked,theme:$('memoryTheme').value};},
 block(){return {count:+$('blockCount').value,total:+$('blockRounds').value,mode:$('blockMode').value,observe:+$('blockObserve').value};}
};
const state={active:'spot',teamMode:'teams',turn:0,scores:[0,0,0,0],totalSolved:0,elapsed:0,timerRunning:false,timerId:null,status:'',tone:'default',spot:null,memory:null,block:null,stageTimers:[]};
function stageTimeout(fn,delay){const id=setTimeout(fn,delay);state.stageTimers.push({type:'timeout',id});return id;}
function stageInterval(fn,delay){const id=setInterval(fn,delay);state.stageTimers.push({type:'interval',id});return id;}
function clearStageTimers(){for(const timer of state.stageTimers){if(timer.type==='interval')clearInterval(timer.id);else clearTimeout(timer.id);}state.stageTimers=[];}
function setStatus(msg,tone='default'){state.status=msg;state.tone=tone;$('statusText').textContent=msg;$('status').dataset.tone=tone;}
function credit(){state.totalSolved++;if(state.teamMode==='teams')state.scores[state.turn]++;}
function advanceTurn(){if(state.teamMode==='teams')state.turn=(state.turn+1)%4;}
function renderTeams(){
 const teams=$('teams'), current=$('currentTeam');
 if(state.teamMode==='together'){
  current.innerHTML='全體合作　<strong>一起完成</strong>';
  teams.innerHTML=`<div class="team-chip" style="grid-column:1/-1">全體已完成 <strong>${state.totalSolved} 次配對／答題</strong></div>`;
  $('nextTeam').disabled=true;return;
 }
 current.innerHTML=`現在輪到　<strong>第 ${state.turn+1} 組</strong>`;
 teams.innerHTML=state.scores.map((score,i)=>`<div class="team-chip ${state.turn===i?'active':''}">第 ${i+1} 組 <strong>${score} 分</strong></div>`).join('');
 $('nextTeam').disabled=false;
}
function showGame(which){
 if(state.active!==which){
  clearStageTimers();
  // A cancelled timer must never leave a stage permanently in a temporary state.
  const mem=state.memory;
  if(['preview','peek','demo'].includes(mem.phase)){mem.phase='play';mem.demoIndexes=[];}
  const blocks=state.block;
  if(blocks.phase==='look')blocks.phase='answer';
  if(blocks.phase==='observe'&&blocks.countdownStarted){blocks.countdownStarted=false;blocks.observeLeft=blocks.observe;}
 }
 state.active=which;
 document.querySelectorAll('.stage-tab').forEach(b=>{const active=b.dataset.game===which;b.classList.toggle('is-active',active);if(active)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
 for(const name of ['spot','memory','block'])$(name+'Settings').classList.toggle('hidden',which!==name);
 const nextNames={spot:'下一關：記憶翻翻牌　→',memory:'下一關：堆疊積木記憶　→',block:'↺　回到第一關'};
 $('nextGame').textContent=nextNames[which];
 const instructions={spot:'兩張卡裡，找出唯一相同的圖案。',memory:'這一關要找兩張相同的圖卡；請先確認規則。',block:'這一關觀察堆疊積木，找出哪一柱有改變。'};
 setStatus(instructions[which]);
 render();
}
function moveNext(){showGame(state.active==='spot'?'memory':state.active==='memory'?'block':'spot');}
function resetCurrent(){clearStageTimers();if(state.active==='spot')state.spot=createSpot();else if(state.active==='memory')state.memory=createMemory();else state.block=createBlock();render();}
function newAllGames(){state.spot=createSpot();state.memory=createMemory();state.block=createBlock();}
/* Every pair of lines in a prime-order projective plane has exactly one point in common. */
function projectiveCards(p){
 const cards=[];
 for(let slope=0;slope<p;slope++)for(let offset=0;offset<p;offset++){
  const card=[];for(let x=0;x<p;x++){const y=(slope*x+offset)%p;card.push(y*p+x);}card.push(p*p+slope);cards.push(card);
 }
 for(let x=0;x<p;x++){const card=[];for(let y=0;y<p;y++)card.push(y*p+x);card.push(p*p+p);cards.push(card);}
 cards.push(Array.from({length:p+1},(_,i)=>p*p+i));return cards;
}
function makeSpotQuestion(game){
 const all=projectiveCards(game.order);
 const a=rand(all.length);let b=rand(all.length-1);if(b>=a)b++;
 game.left=shuffle(all[a]);game.right=shuffle(all[b]);game.common=game.left.find(n=>game.right.includes(n));
 game.solved=false;game.hinted=false;
}
function createSpot(){const cfg=settings.spot();const game={...cfg,round:0,attempts:0,hints:0,startedAt:null,recordEmitted:false};makeSpotQuestion(game);return game;}
function spotPick(id){
 const g=state.spot;if(g.solved||g.round>=g.total)return;
 if(!g.startedAt)g.startedAt=Date.now();
 g.attempts++;
 if(id===g.common){g.solved=true;g.round++;credit();setStatus(`答對了！兩張卡都有「${SPOT_SYMBOLS[id][1]}」！大家一起找到了第 ${g.round} 題。`,'good');
  if(g.round===g.total&&!g.recordEmitted){g.recordEmitted=true;emitGameComplete({game:'spot',symbolsPerCard:g.order+1,rounds:g.total,attempts:g.attempts,hints:g.hints,durationSeconds:elapsedSince(g.startedAt),teamMode:state.teamMode});}
 }
 else{setStatus(`你選了「${SPOT_SYMBOLS[id][1]}」。再看看另一張卡，有沒有一樣的圖案？`,'warn');}
 render();
}
function nextSpotQuestion(){const g=state.spot;if(!g.solved)return;advanceTurn();makeSpotQuestion(g);setStatus('下一題！兩張卡中只有一種圖案相同，慢慢找就好。');render();}
function spotHint(){const g=state.spot;if(g.solved||g.round>=g.total)return;if(!g.startedAt)g.startedAt=Date.now();if(!g.hinted)g.hints++;g.hinted=true;setStatus('金色外框的兩個圖案相同，請一起說出名稱。','gentle');render();}
function spotUI(){const g=state.spot,done=g.round>=g.total;
 $('gameEyebrow').textContent='第一關 · 視覺搜尋';$('gameTitle').textContent='兩張卡，找出一樣的圖案！';$('gameInstruction').textContent='兩張卡恰好有一個共同圖案；找到後點一下。';$('progressName').textContent='已找到';$('progressValue').textContent=`${g.round} / ${g.total}`;
 $('facilitatorTip').textContent='先口語示範「這張有蘋果、那張也有蘋果」，再請病友觀察兩張卡。若找不到，點「給一點提示」。';
 if(done){return {markup:completedMarkup('🔎','共同圖案找到了！',`全體完成 ${g.round} 題。可以進入翻翻牌，或再玩一組。`,'記憶翻翻牌'),actions:''};}
 const drawDisc=(cards,name)=>`<div class="spot-disc" data-name="${name}" data-density="${cards.length}">${cards.map(id=>{
  const [icon,label]=SPOT_SYMBOLS[id];return `<button type="button" class="spot-symbol ${g.hinted&&id===g.common?'hinted':''} ${g.solved&&id===g.common?'solved':''}" data-spot-symbol="${id}" ${g.solved?'disabled':''} aria-label="${escapeHTML(name)}：${escapeHTML(label)}"><span class="picture" aria-hidden="true">${icon}</span><span class="name">${escapeHTML(label)}</span></button>`;
 }).join('')}</div>`;
 return {markup:`<p class="spot-question">請找出兩張卡都有的物品</p><div class="spot-area">${drawDisc(g.left,'圖卡 A')}<div class="spot-vs">＋</div>${drawDisc(g.right,'圖卡 B')}</div>`,actions:g.solved?`<button type="button" class="btn btn-primary" data-action="spot-next">下一題　→</button>`:`<button type="button" class="btn btn-warm" data-action="spot-hint">💡　給一點提示</button><button type="button" class="btn btn-soft" data-action="spot-new">↻　換一組圖卡</button>`};
}
/* Memory stage */
function createMemory(){
 const cfg=settings.memory(),num=cfg.rows*cfg.cols, freeIndex=num%2?Math.floor(num/2):-1;
 const pairs=Math.floor(num/2),pool=LIB[cfg.theme];
 // Each theme contains at least 20 unique cards; 6x6 needs 18 pairs.
 const chosen=shuffle(pool).slice(0,pairs);
 const deck=shuffle(chosen.flatMap(card=>[{...card,matched:false},{...card,matched:false}]));
 if(freeIndex>=0)deck.splice(freeIndex,0,{free:true});
 return {...cfg,deck,total:pairs,matched:0,attempts:0,selected:[],hint:-1,phase:cfg.support==='covered'&&cfg.preview>0?'ready':'play',previewLeft:cfg.preview,startedAt:null,recordEmitted:false};
}
function rememberShown(g,i){const c=g.deck[i];return !c.free&&(g.support==='visible'||c.matched||g.selected.includes(i)||g.phase==='preview'||g.phase==='peek'||(g.phase==='demo'&&g.demoIndexes?.includes(i)));}
function memoryBoard(g){
 return `<div class="memory-grid ${g.cols>=5?'dense':''} ${g.phase==='preview'?'readonly':''}" style="--cols:${g.cols}">${g.deck.map((c,i)=>{
  if(c.free)return `<div class="memory-tile free" aria-label="第 ${i+1} 格，自由格"><span class="tile-index">${i+1}</span><span class="free-mark">★</span></div>`;
  const shown=rememberShown(g,i),disabled=g.phase!=='play'||c.matched||g.selected.includes(i);
  return `<button type="button" class="memory-tile ${shown?'face-up':''} ${c.matched?'matched':''} ${g.hint===i?'hinted':''}" data-memory-index="${i}" ${disabled?'disabled':''} aria-label="第 ${i+1} 張，${c.matched?'已配對的':shown?'翻開的':'蓋住的'}${shown?escapeHTML(c.name):'圖卡'}"><span class="tile-index">${i+1}</span>${shown?`<span class="tile-face"><span class="picture" aria-hidden="true">${c.icon}</span>${g.labels?`<span class="name">${escapeHTML(c.name)}</span>`:''}</span>${c.matched?'<span class="tile-check">✓</span>':''}`:'<span class="tile-back">?</span>'}</button>`;
 }).join('')}</div>`;
}
function memoryUI(){const g=state.memory;
 $('gameEyebrow').textContent='第二關 · 圖像位置記憶';$('gameTitle').textContent='翻兩張牌，找出一對！';$('gameInstruction').textContent=g.support==='visible'?'圖卡都看得見，找兩張一樣的。':'記住翻開過的圖案與位置，找出一模一樣的兩張。';$('progressName').textContent='完成配對';$('progressValue').textContent=`${g.matched} / ${g.total}`;
 $('facilitatorTip').textContent='第 3–4 級混合團體可先用 2×2 看圖配對，再漸進使用蓋牌模式。主持人只給單一步驟提示，不需強調答錯次數。';
 if(g.phase==='complete')return {markup:completedMarkup('🃏','所有圖卡配對成功！',`大家合作找到了 ${g.total} 對圖卡。`,'堆疊積木記憶'),actions:''};
 const board=memoryBoard(g);
 if(g.phase==='ready')return {markup:`<div class="memory-message"><div class="big-symbol">👀</div><h3>先看圖案，再記住位置</h3><p>按下「開始觀察」，圖卡會翻開 ${g.preview} 秒，接著蓋回來。</p></div>`,actions:`<button type="button" class="btn btn-primary" data-action="memory-preview">👀　開始觀察 ${g.preview} 秒</button><button type="button" class="btn btn-soft" data-action="memory-skip">直接開始翻牌</button>`};
 let top=g.phase==='preview'?`<p class="memory-top-label">觀察中：還有 ${g.previewLeft} 秒</p>`:g.phase==='peek'?'<p class="memory-top-label">再看一次，5 秒後蓋牌</p>':`<p class="memory-top-label">目前已嘗試 ${g.attempts} 次　·　${g.cols} 欄 × ${g.rows} 列 ${g.deck.some(c=>c.free)?'· ★ 為自由格':''}</p>`;
 let actions='';
 if(g.phase==='mismatch')actions=`<button type="button" class="btn btn-primary" data-action="memory-cover">${g.support==='visible'?'繼續下一次':'翻回蓋牌'}　→</button>`;
 else if(g.phase==='play')actions=`<button type="button" class="btn btn-warm" data-action="memory-hint" ${g.selected.length!==1?'disabled':''}>💡　提示另一張位置</button><button type="button" class="btn btn-soft" data-action="memory-peek" ${g.support==='visible'?'disabled':''}>👀　再看全部 5 秒</button><button type="button" class="btn btn-soft" data-action="memory-demo" ${g.selected.length?'disabled':''}>示範一對</button>`;
 else if(g.phase==='preview')actions=`<button type="button" class="btn btn-soft" data-action="memory-skip">結束觀察，開始翻牌</button>`;
 return {markup:top+board,actions};
}
function memoryPreview(){const g=state.memory;if(g.phase!=='ready')return;if(!g.startedAt)g.startedAt=Date.now();g.phase='preview';g.previewLeft=g.preview;setStatus(`一起記位置，還有 ${g.previewLeft} 秒。`,'gentle');render();
 const id=stageInterval(()=>{if(g.phase!=='preview'){clearInterval(id);return;}g.previewLeft--;if(g.previewLeft<=0){clearInterval(id);g.phase='play';setStatus('圖卡蓋上了，從第一張開始選吧。');}render();},1000);
}
function memorySkip(){const g=state.memory;if(!['ready','preview'].includes(g.phase))return;if(!g.startedAt)g.startedAt=Date.now();clearStageTimers();g.phase='play';setStatus('開始翻牌！先選一張，再找另一張。');render();}
function memoryPick(i){const g=state.memory,c=g.deck[i];if(g.phase!=='play'||!c||c.free||c.matched||g.selected.includes(i)||g.selected.length>=2)return;if(!g.startedAt)g.startedAt=Date.now();g.hint=-1;g.selected.push(i);
 if(g.selected.length===1){setStatus(`第 ${i+1} 張是「${c.name}」。再選一張看看。`);render();return;}
 const [a,b]=g.selected;g.attempts++;
 if(g.deck[a].key===g.deck[b].key){g.deck[a].matched=g.deck[b].matched=true;g.matched++;g.selected=[];credit();
  if(g.matched===g.total){g.phase='complete';setStatus(`太好了！完成全部 ${g.total} 對，大家一起成功了！`,'good');
   if(!g.recordEmitted){
    g.recordEmitted=true;
    const durationSeconds=Math.max(0,Math.round((Date.now()-(g.startedAt||Date.now()))/1000));
    emitGameComplete({game:'memory',rows:g.rows,cols:g.cols,pairs:g.total,attempts:g.attempts,durationSeconds,mode:g.support,theme:g.theme,previewSeconds:g.preview,teamMode:state.teamMode});
   }
  }else{setStatus(`找到「${c.name}」一對了！大家一起記住其他牌的位置。`,'good');advanceTurn();}
 }else{g.phase='mismatch';setStatus(`這兩張是「${g.deck[a].name}」和「${g.deck[b].name}」，不相同。記一下位置再蓋牌。`,'warn');
  if(g.mismatch!=='manual')stageTimeout(memoryCover,+g.mismatch*1000);
 }
 render();
}
function memoryCover(){const g=state.memory;if(g.phase!=='mismatch')return;clearStageTimers();g.selected=[];g.hint=-1;g.phase='play';advanceTurn();setStatus('換下一次，請慢慢選兩張圖案。');render();}
function memoryHint(){const g=state.memory;if(g.phase!=='play'||g.selected.length!==1)return;const a=g.selected[0];g.hint=g.deck.findIndex((card,i)=>!card.free&&i!==a&&!card.matched&&card.key===g.deck[a].key);setStatus(`和第 ${a+1} 張相同的是金框第 ${g.hint+1} 張，請一起找找。`,'gentle');render();}
function memoryPeek(){const g=state.memory;if(g.phase!=='play'||g.support==='visible')return;g.phase='peek';setStatus('重新看全部圖卡 5 秒，慢慢找位置。','gentle');render();stageTimeout(()=>{if(g.phase==='peek'){g.phase='play';setStatus('圖卡已蓋上，接著選牌。');render();}},5000);}
function memoryDemo(){const g=state.memory;if(g.phase!=='play'||g.selected.length>0)return;const i=g.deck.findIndex(c=>!c.free&&!c.matched);if(i<0)return;const j=g.deck.findIndex((c,k)=>k!==i&&!c.free&&!c.matched&&c.key===g.deck[i].key);
 g.phase='demo';g.demoIndexes=[i,j];setStatus(`示範：第 ${i+1} 張與第 ${j+1} 張都是「${g.deck[i].name}」。一樣就是一對！`,'good');render();stageTimeout(()=>{if(g.phase==='demo'){g.phase='play';g.demoIndexes=[];setStatus('現在換大家來試試看。');render();}},4500);
}
/* Block stage: piled pieces overlap lower pieces by 27–34px. A change is always top-visible. */
function makeBlockQuestion(game){
 const maxLayers=game.count===3?2:game.count===4?3:4;
 game.original=Array.from({length:game.count},()=>Array.from({length:1+rand(maxLayers)},()=>BLOCK_KEYS[rand(BLOCK_KEYS.length)]));
 game.changed=game.original.map(arr=>[...arr]);
 game.changeIndex=rand(game.count);
 const source=game.changed[game.changeIndex];
 let possible=['recolor']; if(source.length<maxLayers)possible.push('add'); if(source.length>=2)possible.push('remove');
 if(game.count===3)possible=['recolor','add'].filter(kind=>kind!=='add'||source.length<maxLayers);
 game.changeType=possible[rand(possible.length)];
 if(game.changeType==='recolor'){
  const old=source[source.length-1];const next=BLOCK_KEYS.filter(c=>c!==old);source[source.length-1]=next[rand(next.length)];
 }else if(game.changeType==='add'){source.push(BLOCK_KEYS[rand(BLOCK_KEYS.length)]);}else source.pop();
 game.phase=game.mode==='compare'?'answer':'observe';game.hinted=false;game.observeLeft=game.observe;game.countdownStarted=false;
}
function createBlock(){const config=settings.block();const game={...config,round:0,attempts:0,hints:0,startedAt:null,recordEmitted:false};makeBlockQuestion(game);return game;}
function blockStackHTML(colors){return `<div class="block-stack">${colors.map((color,layer)=>`<div class="block-brick" data-color="${color}" style="bottom:${layer*33}px;--shift:${layer%2===0?'-5':'5'}px;z-index:${layer+1}"><span>${BLOCK_COLORS[color].replace('色','')}</span></div>`).join('')}</div>`;}
function blockScene(stacks,title,interactive=false,otherClass=''){
 const g=state.block;
 return `<div class="block-scene ${otherClass}"><h3>${title}</h3><div class="block-row">${stacks.map((colors,i)=>`<button type="button" class="block-column ${interactive?'selectable':''} ${interactive&&g.hinted&&i===g.changeIndex?'hinted':''} ${g.phase==='review'&&i===g.changeIndex&&otherClass==='after'?'picked-correct':''}" ${interactive?`data-block-index="${i}"`:'disabled'} aria-label="第 ${i+1} 柱積木，共 ${colors.length} 層">${blockStackHTML(colors)}<span class="column-name">第 ${i+1} 柱</span></button>`).join('')}</div></div>`;
}
function blockChangeText(g){const i=g.changeIndex+1,before=g.original[g.changeIndex],after=g.changed[g.changeIndex];
 if(g.changeType==='recolor')return `第 ${i} 柱：最上層從「${BLOCK_COLORS[before[before.length-1]]}」變成「${BLOCK_COLORS[after[after.length-1]]}」。`;
 if(g.changeType==='add')return `第 ${i} 柱：最上面多了一個「${BLOCK_COLORS[after[after.length-1]]}」積木。`;
 return `第 ${i} 柱：最上面的「${BLOCK_COLORS[before[before.length-1]]}」積木不見了。`;
}
function blockUI(){const g=state.block;
 $('gameEyebrow').textContent='第三關 · 視覺空間記憶';$('gameTitle').textContent='哪一柱積木變了？';$('gameInstruction').textContent=g.mode==='compare'?'同時觀察前後兩個畫面，找出改變的積木柱。':'先記住積木排列，遮住原圖，再找出改變的積木柱。';$('progressName').textContent='已完成';$('progressValue').textContent=`${g.round} / ${g.total}`;
 $('facilitatorTip').textContent='積木上層會遮住下層一部分。可先指導觀察最上層顏色，再比較哪一柱改變；較難時再使用遮蔽記憶。';
 if(g.round>=g.total)return {markup:completedMarkup('🧱','積木記憶挑戰完成！',`大家一起找出了 ${g.round} 次變化。今天的三個遊戲都完成啦！`,'回到第一關'),actions:''};
 let markup='',actions='';
 if(g.phase==='observe'){
  markup=`<div class="block-panel block-one-scene"><p class="block-explain">觀察原本積木，記住每柱最上面的顏色和高度。</p>${g.countdownStarted?`<div style="text-align:center"><span class="block-observe-clock">還有 ${g.observeLeft} 秒</span></div>`:''}${blockScene(g.original,'變化前的積木')}</div>`;
  actions=`${g.observe>0&&!g.countdownStarted?`<button type="button" class="btn btn-warm" data-action="block-countdown">⏱　開始觀察 ${g.observe} 秒</button>`:''}<button type="button" class="btn btn-primary" data-action="block-cover">🙈　現在遮住積木</button>`;
 }else if(g.phase==='covered'){
  markup=`<div class="block-ready"><div class="big-symbol">🙈</div><h3>原本的積木已遮住</h3><p>可以問大家：「剛才第 1 柱是什麼顏色？」準備好再看新的排列。</p></div>`;
  actions=`<button type="button" class="btn btn-primary" data-action="block-show">👀　顯示變化後的積木</button><button type="button" class="btn btn-soft" data-action="block-back">回去再看原圖</button>`;
 }else if(g.phase==='answer'){
  if(g.mode==='compare')markup=`<div class="block-panel"><p class="block-explain">找找看，哪一柱跟原本不一樣？點選右側有變化的柱子。</p><div class="block-duo">${blockScene(g.original,'原本')}${blockScene(g.changed,'現在（點選改變的柱）',true,'after')}</div></div>`;
  else markup=`<div class="block-panel block-one-scene"><p class="block-explain">這是變化後的積木。哪一柱和剛才不同？</p>${blockScene(g.changed,'現在（點選改變的柱）',true,'after')}</div>`;
  actions=`<button type="button" class="btn btn-warm" data-action="block-hint">💡　顯示提示</button>${g.mode==='recall'?'<button type="button" class="btn btn-soft" data-action="block-look">👀　再看原圖 5 秒</button>':''}`;
 }else if(g.phase==='review'){
  markup=`<div class="block-panel"><p class="block-explain">答對了！一起看看改變在哪裡。</p><div class="block-duo">${blockScene(g.original,'原本')}${blockScene(g.changed,'現在',false,'after')}</div><div class="block-review">✓　${blockChangeText(g)}</div></div>`;
  actions=`<button type="button" class="btn btn-primary" data-action="block-next">下一題積木　→</button>`;
 }else if(g.phase==='look'){
  markup=`<div class="block-panel block-one-scene"><p class="block-explain">再觀察 5 秒，留意最上層的積木。</p>${blockScene(g.original,'原本')}</div>`;
 }
 return {markup,actions};
}
function blockCountdown(){const g=state.block;if(g.phase!=='observe'||g.countdownStarted||g.observe===0)return;if(!g.startedAt)g.startedAt=Date.now();g.countdownStarted=true;setStatus('觀察中，可以看看每一柱的顏色和高度。','gentle');render();
 const id=stageInterval(()=>{if(g.phase!=='observe'){clearInterval(id);return;}g.observeLeft--;if(g.observeLeft<=0){clearInterval(id);blockCover();}else render();},1000);
}
function blockCover(){const g=state.block;if(g.phase!=='observe')return;if(!g.startedAt)g.startedAt=Date.now();clearStageTimers();g.phase='covered';setStatus('原本的積木已遮住，準備好了再看變化後的排列。');render();}
function blockShow(){const g=state.block;if(g.phase!=='covered')return;if(!g.startedAt)g.startedAt=Date.now();g.phase='answer';setStatus('請找哪一柱發生改變，回答第幾柱就可以。');render();}
function blockBack(){const g=state.block;if(g.phase!=='covered')return;g.phase='observe';g.countdownStarted=false;g.observeLeft=g.observe;setStatus('再一起看原本的排列，記住最上面的積木。');render();}
function blockLook(){const g=state.block;if(g.phase!=='answer'||g.mode!=='recall')return;g.phase='look';setStatus('再看一次原圖 5 秒，不要急。','gentle');render();stageTimeout(()=>{if(g.phase==='look'){g.phase='answer';setStatus('回到變化後的積木，哪一柱和剛才不一樣？');render();}},5000);}
function blockPick(i){const g=state.block;if(g.phase!=='answer'||i<0||i>=g.count)return;if(!g.startedAt)g.startedAt=Date.now();g.attempts++;
 if(i===g.changeIndex){g.phase='review';g.round++;credit();setStatus(`答對了！${blockChangeText(g)}`,'good');
  if(g.round===g.total&&!g.recordEmitted){g.recordEmitted=true;emitGameComplete({game:'block',columns:g.count,rounds:g.total,attempts:g.attempts,hints:g.hints,mode:g.mode,observeSeconds:g.observe,durationSeconds:elapsedSince(g.startedAt),teamMode:state.teamMode});}
 }else setStatus(`你選了第 ${i+1} 柱。再看看上面積木的顏色或高度，有哪一柱改變了？`,'warn');render();}
function blockHint(){const g=state.block;if(g.phase!=='answer')return;if(!g.startedAt)g.startedAt=Date.now();if(!g.hinted)g.hints++;g.hinted=true;setStatus('金色邊框顯示有變化的積木柱，可以一起觀察。','gentle');render();}
function blockNext(){const g=state.block;if(g.phase!=='review')return;advanceTurn();makeBlockQuestion(g);setStatus(g.mode==='compare'?'新的一題：一起比較前後的積木。':'新的一題：先記住原本的積木。');render();}
// A completed round sends one anonymous aggregate result; no individual patient data.
function elapsedSince(startedAt){return Math.min(86400,Math.max(0,Math.round((Date.now()-(startedAt||Date.now()))/1000)));}
function emitGameComplete(detail){window.dispatchEvent(new CustomEvent('ot:game-complete',{detail}));}
function completedMarkup(emoji,headline,detail,next){return `<div class="game-finished"><span class="celebrate">${emoji}</span><h3>${headline}</h3><p>${detail}<br>可以選擇下一關，也可以回到這關重新練習。</p><button type="button" class="btn btn-primary" data-action="go-next">${escapeHTML(next)}　→</button></div>`;}
function renderTabs(){
 const g=state;const spotDone=g.spot.round>=g.spot.total;const memDone=g.memory.matched>=g.memory.total;const blockDone=g.block.round>=g.block.total;
 $('tab-progress-spot').textContent=spotDone?'✓ 完成':`${g.spot.round}/${g.spot.total}`;
 $('tab-progress-memory').textContent=memDone?'✓ 完成':`${g.memory.matched}/${g.memory.total}`;
 $('tab-progress-block').textContent=blockDone?'✓ 完成':`${g.block.round}/${g.block.total}`;
}
function render(){const {markup,actions}=state.active==='spot'?spotUI():state.active==='memory'?memoryUI():blockUI();$('gameStage').innerHTML=markup;$('stageActions').innerHTML=actions;
 const help={spot:'主持人可請病友先描述一張卡，再看另一張卡，找出重複的物品。',memory:'先讀出牌號，再翻牌。已找到的配對持續顯示，幫助維持注意力。',block:'上面積木會遮住下面一部分；只變動一柱，請比較顏色或高度。'};
 $('helperLine').textContent=help[state.active];renderTeams();renderTabs();}
function renderClock(){const m=Math.floor(state.elapsed/60),s=state.elapsed%60;$('timerDisplay').textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
 const seg=SESSION_PLAN.find(s=>state.elapsed>=s.start*60&&state.elapsed<s.end*60);$('currentSegment').textContent=seg?`目前：${seg.label}`:'已滿 60 分鐘，建議收尾';
 $('planGrid').innerHTML=SESSION_PLAN.map(seg=>`<div class="plan-item ${state.elapsed>=seg.start*60&&state.elapsed<seg.end*60?'current':''}"><strong>${seg.start}–${seg.end} 分</strong><span>${seg.label}<br>${seg.tag}</span></div>`).join('');
}
function toggleClock(){if(state.timerRunning){clearInterval(state.timerId);state.timerId=null;state.timerRunning=false;$('timerToggle').textContent='▶ 繼續';return;}
 if(state.elapsed>=3600)state.elapsed=0;state.timerRunning=true;$('timerToggle').textContent='Ⅱ 暫停';state.timerId=setInterval(()=>{state.elapsed++;renderClock();if(state.elapsed>=3600){toggleClock();$('timerToggle').textContent='↺ 再計時';}},1000);renderClock();}
function applyPreset(level){
 const presets={guided:{spotSize:'2',spotRounds:'3',memorySize:'2x2',memorySupport:'visible',memoryPreview:'0',memoryMismatch:'manual',blockCount:'3',blockMode:'compare',blockRounds:'3',blockObserve:'0'},
 standard:{spotSize:'3',spotRounds:'5',memorySize:'2x3',memorySupport:'covered',memoryPreview:'10',memoryMismatch:'manual',blockCount:'4',blockMode:'recall',blockRounds:'4',blockObserve:'10'},
 advanced:{spotSize:'5',spotRounds:'8',memorySize:'3x4',memorySupport:'covered',memoryPreview:'5',memoryMismatch:'5',blockCount:'5',blockMode:'recall',blockRounds:'6',blockObserve:'10'}};
 Object.entries(presets[level]).forEach(([key,val])=>$(key).value=val);
 $('memoryLabels').checked=true;$('memoryPreview').disabled=$('memorySupport').value==='visible';
}
// Event handlers
$('gameStage').addEventListener('click',e=>{
 const sym=e.target.closest('[data-spot-symbol]');if(sym&&state.active==='spot'){spotPick(+sym.dataset.spotSymbol);return;}
 const mem=e.target.closest('[data-memory-index]');if(mem&&state.active==='memory'){memoryPick(+mem.dataset.memoryIndex);return;}
 const block=e.target.closest('[data-block-index]');if(block&&state.active==='block'){blockPick(+block.dataset.blockIndex);return;}
 const action=e.target.closest('[data-action]');if(action&&action.dataset.action==='go-next')moveNext();
});
$('stageActions').addEventListener('click',e=>{
 const btn=e.target.closest('[data-action]');if(!btn)return;
 const mapping={'spot-hint':spotHint,'spot-next':nextSpotQuestion,'spot-new':()=>{makeSpotQuestion(state.spot);setStatus('已更換圖卡，請找出共同的圖案。');render();},
 'memory-preview':memoryPreview,'memory-skip':memorySkip,'memory-cover':memoryCover,'memory-hint':memoryHint,'memory-peek':memoryPeek,'memory-demo':memoryDemo,
 'block-countdown':blockCountdown,'block-cover':blockCover,'block-show':blockShow,'block-back':blockBack,'block-look':blockLook,'block-hint':blockHint,'block-next':blockNext};
 if(mapping[btn.dataset.action])mapping[btn.dataset.action]();
});
document.querySelectorAll('[data-game]').forEach(btn=>btn.addEventListener('click',()=>showGame(btn.dataset.game)));
$('nextGame').addEventListener('click',moveNext);
$('restartGame').addEventListener('click',()=>{resetCurrent();setStatus('本關已重新出題，大家從這一題開始。');});
$('nextTeam').addEventListener('click',()=>{state.turn=(state.turn+1)%4;setStatus(`現在輪到第 ${state.turn+1} 組。`);renderTeams();});
$('teamMode').addEventListener('change',()=>{state.teamMode=$('teamMode').value;state.turn=0;setStatus(state.teamMode==='together'?'已切換為全體合作，所有人都可以一起回答。':'已切換為四組輪流。');renderTeams();});
$('applySettings').addEventListener('click',()=>{resetCurrent();setStatus('新的難度與規則已套用，本關已重新出題。','gentle');});
$('levelPreset').addEventListener('change',()=>{applyPreset($('levelPreset').value);setStatus('已選擇分級建議。點擊右側「套用設定並重出本關」後開始使用。','gentle');});
$('memorySupport').addEventListener('change',()=>{$('memoryPreview').disabled=$('memorySupport').value==='visible';});
$('projectorBtn').addEventListener('click',()=>{const enabled=document.body.classList.toggle('projector');$('projectorBtn').setAttribute('aria-pressed',String(enabled));$('projectorBtn').textContent=enabled?'▣　一般模式':'⛶　投影模式';window.scrollTo({top:0,behavior:'smooth'});});
$('guideOpen').addEventListener('click',()=>$('guideDialog').showModal());$('guideClose').addEventListener('click',()=>$('guideDialog').close());$('guideOkay').addEventListener('click',()=>$('guideDialog').close());
$('timerToggle').addEventListener('click',toggleClock);
$('timerReset').addEventListener('click',()=>{if(state.timerRunning)toggleClock();state.elapsed=0;$('timerToggle').textContent='▶ 開始';renderClock();});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('projector')&&!$('guideDialog').open){document.body.classList.remove('projector');$('projectorBtn').textContent='⛶　投影模式';$('projectorBtn').setAttribute('aria-pressed','false');}});
// Guided is the default for a low-demand first round; can switch to standard/challenge.
applyPreset('guided');newAllGames();setStatus('先從找共同圖案開始。請大家一起觀察，不必搶答。');render();renderClock();
})();
