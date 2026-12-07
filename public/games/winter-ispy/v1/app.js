'use strict';
const ICONS=window.WINTER_ICONS;
const ICON_BY_ID=Object.fromEntries(ICONS.map(icon=>[icon.id,icon]));
const SVG_NS='http://www.w3.org/2000/svg';
const $=id=>document.getElementById(id);
const config={
 quantity:{
  1:{kinds:[1,2],totals:[6,7,8],defaultKinds:1,desc:'找 1～2 種物品，共找 6～8 個。適合先熟悉圖片與點選方式。'},
  2:{kinds:[2,3],totals:[8],defaultKinds:2,desc:'找 2～3 種物品，共找 8 個。需要在兩種以上目標間切換。'},
  3:{kinds:[2,3],totals:[10],defaultKinds:3,desc:'找 2～3 種物品，共找 10 個。提高搜尋次數與持續注意。'}
 },
 category:{
  1:{kinds:[1],totals:[6,7,8],defaultKinds:1,desc:'只找 1 種物品，共找 6～8 個。先用固定目標建立成功經驗。'},
  2:{kinds:[2,3],totals:[8],defaultKinds:2,desc:'找 2～3 種不同物品，共找 8 個。練習辨認與分類。'},
  3:{kinds:[4,5],totals:[10],defaultKinds:4,desc:'找 4～5 種不同物品，共找 10 個。增加辨別種類的負荷。'}
 }
};
const DENSITIES={low:{rows:5,cols:7,size:101},medium:{rows:6,cols:9,size:91},high:{rows:7,cols:11,size:81}};
const state={mode:'quantity',level:1,manualPicks:[],round:null,found:new Set(),hintedId:null,revealed:false,paused:false,completed:false,timerId:null,timerEnd:0,timeLeft:0,timerActive:false,soundContext:null};
const iconSVG=id=>`<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#icon-${id}"></use></svg>`;
function shuffled(array){const items=[...array];for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;}
function sample(array,count){return shuffled(array).slice(0,count);}
function setFeedback(message,kind='normal'){$('feedback').className=`feedback${kind==='success'?' success':kind==='neutral'?' neutral':''}`;$('feedback-text').textContent=message;}
function clearTimer(){if(state.timerId!==null){clearInterval(state.timerId);state.timerId=null;}}
function timeLabel(sec){return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;}
function renderTime(){let label='不限時間';if(state.round?.timerSeconds){label=state.completed?'已完成':state.timerActive?`${timeLabel(state.timeLeft)} 剩餘`:state.timeLeft===0?'時間到':`${timeLabel(state.timeLeft)} 已暫停`;}const el=$('time-display');el.textContent=label;el.classList.toggle('warning',state.timerActive&&state.timeLeft<=20);}
function tickTimer(){if(!state.timerActive||state.paused||state.completed)return;state.timeLeft=Math.max(0,Math.ceil((state.timerEnd-Date.now())/1000));renderTime();if(state.timeLeft<=0){state.timerActive=false;clearTimer();state.paused=true;$('board-frame').classList.add('board-paused');$('pause-btn').textContent='▶ 繼續（不計時）';setFeedback(`這回合時間到了，已找到 ${state.found.size} 個。可以繼續，不限時完成。`,'neutral');}}
function startTimer(seconds){clearTimer();state.timeLeft=seconds;state.timerActive=seconds>0;if(state.timerActive){state.timerEnd=Date.now()+seconds*1000;state.timerId=setInterval(tickTimer,250);}renderTime();}
function rebuildSelect(el,options,current,display){el.innerHTML='';options.forEach(n=>{const opt=document.createElement('option');opt.value=n;opt.textContent=display(n);el.append(opt);});el.value=String(options.includes(+current)?+current:options[0]);}
function syncConfig(){const cfg=config[state.mode][state.level];const oldKinds=+$('kind-select').value;const oldTotal=+$('count-select').value;rebuildSelect($('kind-select'),cfg.kinds,oldKinds||cfg.defaultKinds,n=>`${n} 種`);rebuildSelect($('count-select'),cfg.totals,oldTotal||cfg.totals[0],n=>`${n} 個`);$('level-summary').textContent=cfg.desc;
 $('mode-quantity').classList.toggle('selected',state.mode==='quantity');$('mode-quantity').setAttribute('aria-pressed',String(state.mode==='quantity'));
 $('mode-category').classList.toggle('selected',state.mode==='category');$('mode-category').setAttribute('aria-pressed',String(state.mode==='category'));
 document.querySelectorAll('.level').forEach(btn=>{const active=+btn.dataset.level===state.level;btn.classList.toggle('selected',active);btn.setAttribute('aria-pressed',String(active));});
}
function renderPickIcons(){const holder=$('pick-icons');holder.innerHTML='';ICONS.forEach(icon=>{const btn=document.createElement('button');btn.type='button';btn.className=`pick-icon${state.manualPicks.includes(icon.id)?' active':''}`;btn.innerHTML=`${iconSVG(icon.id)}<span>${icon.name}</span>`;btn.setAttribute('aria-pressed',String(state.manualPicks.includes(icon.id)));btn.title=`選取${icon.name}`;btn.addEventListener('click',()=>{if(state.manualPicks.includes(icon.id))state.manualPicks=state.manualPicks.filter(id=>id!==icon.id);else state.manualPicks.push(icon.id);renderPickIcons();});holder.append(btn);});}
function computeTargetTypes(numKinds){const fixed=state.manualPicks.slice(0,numKinds);if(!state.round&&state.level===1&&fixed.length===0)fixed.push('snowflake');const others=ICONS.map(i=>i.id).filter(id=>!fixed.includes(id));return [...fixed,...sample(others,numKinds-fixed.length)];}
function distributeTotal(total,kinds){const counts=Array.from({length:kinds},()=>Math.floor(total/kinds));sample([...counts.keys()],total%kinds).forEach(index=>counts[index]++);return counts;}
function makeBoardData(){const numberKinds=+$('kind-select').value;const totalTargets=+$('count-select').value;const targetTypes=computeTargetTypes(numberKinds);const portions=distributeTotal(totalTargets,numberKinds);
 const targetCounts=Object.fromEntries(targetTypes.map((type,i)=>[type,portions[i]]));
 let density=$('density-select').value;if(density==='auto')density=['','low','medium','high'][state.level];
 const {cols,rows,size}=DENSITIES[density];const numObjects=cols*rows;const distractorPool=ICONS.map(i=>i.id).filter(id=>!targetTypes.includes(id));let idx=0;let currentShuffle=shuffled(distractorPool);const distractors=[];
 for(let n=0;n<numObjects-totalTargets;n++){if(idx>=currentShuffle.length){currentShuffle=shuffled(distractorPool);idx=0;}distractors.push(currentShuffle[idx++]);}
 const types=shuffled([...targetTypes.flatMap(id=>Array(targetCounts[id]).fill(id)),...distractors]);
 const marginX=53,marginY=49,usableX=1100-2*marginX,usableY=720-2*marginY;const cellW=usableX/cols,cellH=usableY/rows;const scatter=$('layout-select').value==='scatter';
 const cells=shuffled(Array.from({length:numObjects},(_,i)=>({row:Math.floor(i/cols),col:i%cols})));
 const objects=types.map((type,index)=>{const {row,col}=cells[index];const jitterX=scatter?(Math.random()-.5)*cellW*.25:0;const jitterY=scatter?(Math.random()-.5)*cellH*.22:0;const angle=scatter?(Math.random()-.5)*19:0;const variedSize=scatter?size*(.93+Math.random()*.14):size;return {id:`obj-${index}`,type,isTarget:Object.hasOwn(targetCounts,type),x:marginX+(col+.5)*cellW+jitterX,y:marginY+(row+.5)*cellH+jitterY,size:variedSize,angle};});
 return {objects,targetTypes,targetCounts,totalTargets,numKinds:numberKinds,density,layout:$('layout-select').value,mono:$('color-select').value==='mono',timerSeconds:+$('timer-select').value,mode:state.mode,level:state.level};
}
function createSvg(tag,attributes={}){const node=document.createElementNS(SVG_NS,tag);Object.entries(attributes).forEach(([key,val])=>node.setAttribute(key,String(val)));return node;}
function createBoardItem(obj){const group=createSvg('g',{class:'board-item',transform:`translate(${obj.x.toFixed(2)} ${obj.y.toFixed(2)}) rotate(${obj.angle.toFixed(2)})`,role:'button',tabindex:'0','data-id':obj.id,'aria-label':`${ICON_BY_ID[obj.type].name}，可點選`});const radius=obj.size*.53;
 group.append(createSvg('circle',{class:'hint-ring',cx:0,cy:0,r:radius+3}));group.append(createSvg('circle',{class:'found-ring',cx:0,cy:0,r:radius+3}));group.append(createSvg('use',{class:'object-graphic',href:`#icon-${obj.type}`,x:-obj.size/2,y:-obj.size/2,width:obj.size,height:obj.size}));
 const check=createSvg('text',{class:'found-check',x:obj.size*.26,y:-obj.size*.25,'text-anchor':'middle'});check.textContent='✓';group.append(check);
 group.append(createSvg('rect',{class:'object-hit',x:-obj.size*.56,y:-obj.size*.56,width:obj.size*1.12,height:obj.size*1.12,rx:8}));
 group.addEventListener('click',()=>selectObject(obj.id));group.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectObject(obj.id);}});
 return group;
}
function buildBoard(){const root=$('game-board');root.replaceChildren();root.append(createSvg('rect',{x:0,y:0,width:1100,height:720,fill:'#fff'}));const decorations=createSvg('g',{class:'board-decoration'});
 const count=state.round.density==='low'?0:state.round.density==='medium'?18:36;
 for(let i=0;i<count;i++){decorations.append(createSvg('circle',{cx:12+Math.random()*1076,cy:12+Math.random()*696,r:1.5+Math.random()*2.7,fill:'#d5eaf5',opacity:.75}));}
 root.append(decorations);for(const object of state.round.objects){root.append(createBoardItem(object));}
 $('board-frame').classList.toggle('is-monochrome',state.round.mono);$('stage').classList.toggle('is-monochrome',state.round.mono);$('board-level').textContent=['','入門關','基礎關','挑戰關'][state.round.level];
}
function renderTargets(){const holder=$('target-cards');holder.innerHTML='';for(const id of state.round.targetTypes){const quantity=state.round.targetCounts[id];const found=state.round.objects.filter(obj=>obj.type===id&&state.found.has(obj.id)).length;const card=document.createElement('div');card.className=`target-card${found===quantity?' finished':''}`;card.innerHTML=`<div class="target-pic">${iconSVG(id)}</div><div class="target-name"><strong>${ICON_BY_ID[id].name}</strong><span class="target-count">${found} / ${quantity}</span><span class="small-note">${found===quantity?'✓ 全部找到了':'還有 '+(quantity-found)+' 個'}</span></div>`;holder.append(card);}
 $('target-kind-label').textContent=state.round.numKinds;
}
function renderProgress(){const total=state.round.totalTargets;const found=state.found.size;$('progress-text').textContent=`${found} / ${total}`;$('board-counter').textContent=`${found} / ${total}`;$('progressbar').setAttribute('aria-valuemax',String(total));$('progressbar').setAttribute('aria-valuenow',String(found));$('progress-fill').style.width=`${found/total*100}%`;renderTargets();}
function syncBoardVisuals(){const elements=$('game-board').querySelectorAll('.board-item');for(const group of elements){const id=group.dataset.id;const found=state.found.has(id);group.classList.toggle('found',found);group.classList.toggle('hinted',id===state.hintedId&&!found);group.classList.toggle('revealed',state.revealed&&!found&&state.round.objects.find(obj=>obj.id===id)?.isTarget);group.setAttribute('aria-label',`${ICON_BY_ID[state.round.objects[Number(id.slice(4))].type].name}${found?'，已找到':'，可點選'}`);}
 $('reveal-btn').classList.toggle('active',state.revealed);$('reveal-btn').textContent=state.revealed?'◎ 隱藏答案圈':'◎ 標示剩餘圖案';}
function beep(){if(!$('sound-toggle').checked)return;try{const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;if(!state.soundContext)state.soundContext=new AudioContext();const ctx=state.soundContext;if(ctx.state==='suspended')ctx.resume();const time=ctx.currentTime;for(let i=0;i<2;i++){const osc=ctx.createOscillator();const gain=ctx.createGain();osc.type='sine';osc.frequency.value=i===0?575:740;gain.gain.setValueAtTime(0.0001,time+i*.11);gain.gain.exponentialRampToValueAtTime(.045,time+i*.11+.015);gain.gain.exponentialRampToValueAtTime(.0001,time+i*.11+.16);osc.connect(gain);gain.connect(ctx.destination);osc.start(time+i*.11);osc.stop(time+i*.11+.17);}}catch(error){/* Audio is an optional enhancement. */}}
function selectObject(id){if(state.paused||state.completed)return;const item=state.round.objects.find(obj=>obj.id===id);if(!item)return;if(state.found.has(id)){setFeedback('這個物品已經找過了，試著找另一個。','neutral');return;}
 if(item.isTarget){state.found.add(id);if(state.hintedId===id)state.hintedId=null;beep();syncBoardVisuals();renderProgress();setFeedback(`找到了！這是「${ICON_BY_ID[item.type].name}」。目前找到 ${state.found.size} / ${state.round.totalTargets} 個。`,'success');if(state.found.size===state.round.totalTargets)completeRound();}
 else{const group=$('game-board').querySelector(`[data-id="${id}"]`);group?.classList.add('wrong');setTimeout(()=>group?.classList.remove('wrong'),420);setFeedback(`這是「${ICON_BY_ID[item.type].name}」。再看看上方指定要找的物品。`,'neutral');}
}
function completeRound(){state.completed=true;state.timerActive=false;clearTimer();state.hintedId=null;state.revealed=false;syncBoardVisuals();renderTime();const names=state.round.targetTypes.map(id=>ICON_BY_ID[id].name).join('、');$('completion').hidden=false;$('completion-heading').textContent='太好了，這一關完成！';$('completion-details').textContent=`共找到 ${state.round.totalTargets} 個目標：${names}。`;$('hint-btn').disabled=true;$('reveal-btn').disabled=true;$('pause-btn').disabled=true;setFeedback('全部找到囉！可以一起看看完成的圖案，再換下一題。','success');}
function newRound(){state.round=makeBoardData();state.found=new Set();state.hintedId=null;state.revealed=false;state.paused=false;state.completed=false;$('completion').hidden=true;$('hint-btn').disabled=false;$('reveal-btn').disabled=false;$('pause-btn').disabled=false;$('pause-btn').textContent='⏸ 暫停';$('board-frame').classList.remove('board-paused');$('stage-title').textContent=state.round.level===1?'從簡單的冬季物品開始找！':state.round.level===2?'仔細看，找出冬季物品！':'冬日尋寶挑戰：找出所有目標！';$('stage-instruction').textContent=`找 ${state.round.numKinds} 種物品、共 ${state.round.totalTargets} 個；看到一樣，就點一下。`;
 buildBoard();renderProgress();syncBoardVisuals();startTimer(state.round.timerSeconds);setFeedback('新的題目準備好了！先看看上方目標，再到圖片裡找一找。');}
function showHint(){if(state.paused||state.completed)return;const rem=state.round.objects.filter(obj=>obj.isTarget&&!state.found.has(obj.id));if(!rem.length)return;const alternatives=rem.filter(obj=>obj.id!==state.hintedId);const chosen=sample(alternatives.length?alternatives:rem,1)[0];state.hintedId=chosen.id;syncBoardVisuals();setFeedback(`提示：我用黃色圈出一個「${ICON_BY_ID[chosen.type].name}」，找到後點一下。`);}
function toggleReveal(){if(state.paused||state.completed)return;state.revealed=!state.revealed;syncBoardVisuals();setFeedback(state.revealed?'已用黃色虛線圈出所有尚未找到的目標。':'已隱藏答案圈，繼續自己找看看。');}
function togglePause(){if(state.completed)return;state.paused=!state.paused;$('board-frame').classList.toggle('board-paused',state.paused);if(state.paused){if(state.timerActive){state.timeLeft=Math.max(0,Math.ceil((state.timerEnd-Date.now())/1000));clearTimer();}setFeedback('遊戲已暫停，準備好後可繼續。','neutral');$('pause-btn').textContent='▶ 繼續';}else{if(state.timerActive){state.timerEnd=Date.now()+state.timeLeft*1000;state.timerId=setInterval(tickTimer,250);}setFeedback('繼續找吧！上方有這一關要找的物品。');$('pause-btn').textContent='⏸ 暫停';}renderTime();}
async function toggleFullscreen(){try{if(document.fullscreenElement){await document.exitFullscreen();}else if($('stage').requestFullscreen){await $('stage').requestFullscreen();}else{setFeedback('這個瀏覽器不支援網頁全螢幕，仍可使用瀏覽器的全螢幕功能。','neutral');}}catch(error){setFeedback('無法進入全螢幕，請確認瀏覽器是否允許全螢幕顯示。','neutral');}}
function bindEvents(){for(const name of ['quantity','category'])$( `mode-${name}`).addEventListener('click',()=>{state.mode=name;syncConfig();});document.querySelectorAll('.level').forEach(btn=>btn.addEventListener('click',()=>{state.level=+btn.dataset.level;const cfg=config[state.mode][state.level];syncConfig();$('kind-select').value=cfg.defaultKinds;$('count-select').value=cfg.totals[0];}));$('new-round').addEventListener('click',newRound);$('complete-next').addEventListener('click',newRound);$('hint-btn').addEventListener('click',showHint);$('reveal-btn').addEventListener('click',toggleReveal);$('pause-btn').addEventListener('click',togglePause);$('fullscreen-btn').addEventListener('click',toggleFullscreen);$('clear-picks').addEventListener('click',()=>{state.manualPicks=[];renderPickIcons();});document.addEventListener('fullscreenchange',()=>{$('fullscreen-btn').textContent=document.fullscreenElement?'⛶ 離開全螢幕':'⛶ 投影全螢幕';});}
function init(){bindEvents();syncConfig();renderPickIcons();newRound();}
init();
// 小型開發測試介面；不影響一般使用。
window.__WINTER_SPY_TEST__={getState:()=>({mode:state.mode,level:state.level,round:state.round,found:[...state.found],paused:state.paused,completed:state.completed}),selectObject,newRound};
