'use strict';

// 原創團體活動輔助工具：非標準化心理測驗，無雲端上傳、無個案識別資料。
const $ = (id) => document.getElementById(id);
const COLORS = [
  {id:'red', name:'紅', hex:'#ff6073'},
  {id:'blue', name:'藍', hex:'#64adff'},
  {id:'green', name:'綠', hex:'#66e3ad'},
  {id:'yellow', name:'黃', hex:'#ffe178'}
];
const STIMULI = {
  numbers:Array.from({length:9},(_,i)=>({id:String(i+1),symbol:String(i+1),label:`數字 ${i+1}`})),
  shapes:[
    {id:'circle',symbol:'●',label:'圓形'},{id:'triangle',symbol:'▲',label:'三角形'},
    {id:'square',symbol:'■',label:'正方形'},{id:'star',symbol:'★',label:'星形'},
    {id:'diamond',symbol:'◆',label:'菱形'},{id:'heart',symbol:'♥',label:'愛心'},
    {id:'plus',symbol:'✚',label:'十字形'},{id:'hexagon',symbol:'⬢',label:'六邊形'}
  ],
  objects:[
    {id:'apple',symbol:'🍎',label:'蘋果'},{id:'car',symbol:'🚗',label:'汽車'},
    {id:'cat',symbol:'🐱',label:'貓咪'},{id:'cup',symbol:'☕',label:'杯子'},
    {id:'key',symbol:'🔑',label:'鑰匙'},{id:'clock',symbol:'⏰',label:'鬧鐘'},
    {id:'umbrella',symbol:'☂️',label:'雨傘'},{id:'banana',symbol:'🍌',label:'香蕉'}
  ]
};
// 各種模式都可獨立選擇每題 1–5 個刺激；預設以易到難配合 20/15/10/8/5 秒。
const PRESETS = [
  {rounds:6, stroopRule:'word', colors:'2', congruent:'0.75',kind:'numbers',seconds:'20',ratio:'0.5',items:'1'},
  {rounds:10,stroopRule:'ink', colors:'2', congruent:'0.75',kind:'shapes', seconds:'15',ratio:'0.5',items:'2'},
  {rounds:12,stroopRule:'ink', colors:'3', congruent:'0.5', kind:'objects',seconds:'10',ratio:'0.5',items:'3'},
  {rounds:16,stroopRule:'ink', colors:'4', congruent:'0.25',kind:'numbers',seconds:'8',ratio:'0.7',items:'4'},
  {rounds:20,stroopRule:'switch',colors:'4',congruent:'0',kind:'shapes', seconds:'5',ratio:'0.7',items:'5'}
];
const state = {
  mode:'stroop',page:'setup',step:'ready',config:null,trials:[],index:0,records:[],
  timeout:null,ticker:null,deadline:0,remainingMs:10000,paused:false,trialResponse:null,
  sessionTime:null
};

function shuffle(input){
  const a=[...input];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
function sample(items){return items[Math.floor(Math.random()*items.length)];}
function formatPct(value){return value===null?'—':`${Math.round(value*100)}%`;}
function mean(values){return values.length ? Math.round(values.reduce((a,b)=>a+b,0)/values.length):null;}
function selectPage(name){
  state.page=name;
  ['setup','play','result'].forEach((p)=>$(p+'Page').classList.toggle('hidden',p!==name));
  document.body.classList.toggle('session-playing',name==='play');
  window.scrollTo({top:0,behavior:'instant'});
}
function setMode(mode){
  state.mode=mode;
  $('modeStroop').classList.toggle('active',mode==='stroop');
  $('modeGo').classList.toggle('active',mode==='go');
  $('modeStroop').setAttribute('aria-pressed',String(mode==='stroop'));
  $('modeGo').setAttribute('aria-pressed',String(mode==='go'));
  $('stroopSettings').classList.toggle('hidden',mode!=='stroop');
  $('goSettings').classList.toggle('hidden',mode!=='go');
}
function updateTarget(preferred){
  const items=STIMULI[$('stimulusKind').value];
  const previous=preferred||$('goTarget').value;
  $('goTarget').replaceChildren();
  for(const item of items){
    const opt=document.createElement('option');opt.value=item.id;opt.textContent=`${item.symbol} ${item.label}`;
    $('goTarget').append(opt);
  }
  $('goTarget').value=items.some((item)=>item.id===previous)?previous:(items.find((x)=>x.id==='3')||items[0]).id;
}
function applyPreset(index){
  const p=PRESETS[index];
  $('roundCount').value=String(p.rounds);$('stroopRule').value=p.stroopRule;
  $('colorCount').value=p.colors;$('congruentRatio').value=p.congruent;
  $('stimulusKind').value=p.kind;updateTarget();$('timeLimitSec').value=p.seconds;$('goRatio').value=p.ratio;
  $('stroopItemCount').value=p.items;$('goItemCount').value=p.items;
  for(const btn of document.querySelectorAll('.preset-btn')){
    const active=Number(btn.dataset.preset)===index;
    btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));
  }
}
function markCustom(){
  for(const btn of document.querySelectorAll('.preset-btn')){btn.classList.remove('active');btn.setAttribute('aria-pressed','false');}
}
function makeTrials(config){
  const n=config.rounds;
  if(config.mode==='stroop'){
    const palette=COLORS.slice(0,config.colors);
    return Array.from({length:n},(_,i)=>{
      const rule=config.stroopRule==='switch'?(Math.floor(i/2)%2===0?'word':'ink'):config.stroopRule;
      const tokens=Array.from({length:config.stroopItems},()=>{
        const word=sample(palette);
        const isMatch=Math.random()<config.congruent;
        const ink=isMatch?word:sample(palette.filter((x)=>x.id!==word.id));
        return {word,ink,isMatch};
      });
      return {rule,tokens};
    });
  }
  const items=STIMULI[config.kind];
  const target=items.find((item)=>item.id===config.target)||items[0];
  const flags=shuffle(Array.from({length:n},(_,i)=>i<Math.max(1,Math.min(n-1,Math.round(n*config.goRatio)))));
  const otherItems=items.filter((x)=>x.id!==target.id);
  return flags.map((isGo)=>{
    // 每題所有刺激互不重複。Go 題恰有 1 個目標，No-Go 題完全沒有目標。
    const distractors=shuffle(otherItems).slice(0,config.goItems-(isGo?1:0));
    const stimuli=shuffle(isGo?[target,...distractors]:distractors);
    return {isGo,stimuli,target};
  });
}
function readConfig(){
  return {
    mode:state.mode,groups:$('groupMode').value,rounds:Number($('roundCount').value),
    stroopRule:$('stroopRule').value,colors:Number($('colorCount').value),congruent:Number($('congruentRatio').value),
    kind:$('stimulusKind').value,target:$('goTarget').value,seconds:Number($('timeLimitSec').value),goRatio:Number($('goRatio').value),
    stroopItems:Number($('stroopItemCount').value),goItems:Number($('goItemCount').value)
  };
}
function currentTeam(){return state.config.groups==='teams'?(state.index%2===0?'A 隊':'B 隊'):'全體';}
function clearCurrentTimer(){
  if(state.timeout!==null){clearTimeout(state.timeout);state.timeout=null;}
  if(state.ticker!==null){clearInterval(state.ticker);state.ticker=null;}
}
function remainingTime(){
  return state.paused?state.remainingMs:Math.max(0,state.deadline-performance.now());
}
function renderTimer(){
  const remain=remainingTime();
  $('timerValue').textContent=String(Math.ceil(remain/1000));
  $('timerFill').style.width=`${Math.max(0,Math.min(100,100*remain/(state.config.seconds*1000)))}%`;
  $('timerFill').classList.toggle('timer-urgent',remain<=3000);
}
function beginCountdown(){
  state.paused=false;
  state.deadline=performance.now()+state.remainingMs;
  $('pauseBtn').textContent='⏸ 暫停';
  $('pauseBtn').setAttribute('aria-pressed','false');
  $('pauseNotice').classList.add('hidden');
  $('pauseBtn').disabled=false;
  $('timerHelp').textContent=`每題 ${state.config.seconds} 秒，時間到自動換題`;
  renderTimer();
  clearCurrentTimer();
  state.timeout=setTimeout(finishCurrentRound,state.remainingMs);
  state.ticker=setInterval(renderTimer,75);
}
function pauseTimer(fromBackground=false){
  if(state.page!=='play'||state.step!=='stimulus'||state.paused)return;
  state.remainingMs=remainingTime();
  clearCurrentTimer();
  state.paused=true;
  $('pauseBtn').textContent='▶ 繼續';
  $('pauseBtn').setAttribute('aria-pressed','true');
  $('pauseNotice').textContent=fromBackground?'切換視窗，已自動暫停；請按「繼續」恢復。':'已暫停，請按「繼續」恢復倒數。';
  $('pauseNotice').classList.remove('hidden');
  disableResponseControls();
  renderTimer();
}
function resumeTimer(){
  if(state.page!=='play'||state.step!=='stimulus'||!state.paused)return;
  if(state.remainingMs<=0){state.paused=false;finishCurrentRound();return;}
  enableResponseControls();
  beginCountdown();
}
function togglePause(){if(state.paused)resumeTimer();else pauseTimer();}
function disableResponseControls(){
  ['correctBtn','wrongBtn','skipBtn'].forEach(id=>$(id).disabled=true);
  $('goPressBtn').disabled=true;
}
function enableResponseControls(){
  if(state.config.mode==='stroop'){
    ['correctBtn','wrongBtn','skipBtn'].forEach(id=>$(id).disabled=state.trialResponse!==null);
  }else $('goPressBtn').disabled=state.trialResponse!==null;
}
function startSession(){
  clearCurrentTimer();state.config=readConfig();state.trials=makeTrials(state.config);
  state.records=[];state.index=0;state.sessionTime=new Date();state.trialResponse=null;
  selectPage('play');showRound();
}
function setStimuli(stimuli){
  // 保留排列順序與序號；由左到右讀取，報表也依相同順序輸出。
  const board=$('stimulusBoard');
  board.dataset.count=String(stimuli.length);
  board.style.setProperty('--tile-count',String(stimuli.length));
  const cells=stimuli.map((stimulus,i)=>{
    const cell=document.createElement('div');cell.className='stimulus-cell';
    const index=document.createElement('span');index.className='stimulus-index';index.textContent=String(i+1);
    const value=document.createElement('span');value.className='stimulus-char';
    value.textContent=stimulus.text;value.style.color=stimulus.color||'#f4faff';
    cell.append(index,value);return cell;
  });
  board.replaceChildren(...cells);
}
function stroopRecord(trial,status,elapsed){
  const characters=trial.tokens.map(x=>x.word.name).join('、');
  const inks=trial.tokens.map(x=>x.ink.name).join('、');
  const matchCount=trial.tokens.filter(x=>x.isMatch).length;
  const congruent=matchCount===trial.tokens.length?'全部一致':matchCount===0?'全部干擾':'部分一致';
  return {index:state.index+1,team:currentTeam(),rule:trial.rule,stimulus:characters,
    ink:inks,congruent,status,clicked:'',rt:null,actionMs:elapsed,
    itemCount:trial.tokens.length,
    target:trial.tokens.map(x=>trial.rule==='word'?x.word.name:x.ink.name).join('、')};
}
function showRound(){
  clearCurrentTimer();
  if(state.index>=state.trials.length){showResults();return;}
  const c=state.config,trial=state.trials[state.index];
  state.step='stimulus';state.trialResponse=null;state.remainingMs=c.seconds*1000;state.paused=false;
  $('progressText').textContent=`第 ${state.index+1} 題／共 ${c.rounds} 題`;
  $('progressFill').style.width=`${(state.index/c.rounds)*100}%`;
  $('runningCorrect').textContent=`已記錄 ${state.records.length} 題`;
  $('teamLabel').textContent=currentTeam()+(c.groups==='teams'?'作答':'合作');
  $('stroopControls').classList.toggle('hidden',c.mode!=='stroop');
  $('goControls').classList.toggle('hidden',c.mode!=='go');
  $('roundStatus').textContent='時間到會自動換下一題。';
  if(c.mode==='stroop'){
    $('playModeLabel').textContent='STROOP · 說字 / 說色';
    const isWord=trial.rule==='word';
    $('playTitle').textContent=isWord?'請念出國字':'請說字體顏色';
    $('instructionBanner').textContent=isWord?'由左到右：依序念出所有「國字」':'由左到右：依序說出每個字的「字體顏色」，不要念國字';
    setStimuli(trial.tokens.map(x=>({text:x.word.name,color:x.ink.hex})));
    $('stimulusHint').textContent=`由左到右依序回答全部 ${trial.tokens.length} 個字；帶領者判定整題正誤`;
  }else{
    $('playModeLabel').textContent='GO / NO-GO · 看到才按';
    $('playTitle').textContent='看到目標，才按下按鈕';
    $('instructionBanner').textContent=`只要任一格有「${trial.target.symbol} ${trial.target.label}」就按一次！`;
    setStimuli(trial.stimuli.map(x=>({text:x.symbol})));
    $('stimulusHint').textContent=`本題共有 ${trial.stimuli.length} 個刺激；全部沒有目標就不要按`;
    $('goCaption').textContent='任何一格有目標 → 按一次；全部都沒有 → 不按，等待下一題';
  }
  enableResponseControls();beginCountdown();
}
function recordStroop(status){
  if(state.page!=='play'||state.config.mode!=='stroop'||state.step!=='stimulus'||state.paused||state.trialResponse!==null)return;
  if(remainingTime()<=0){finishCurrentRound();return;}
  const trial=state.trials[state.index];
  const elapsed=Math.round(state.config.seconds*1000-remainingTime());
  state.records.push(stroopRecord(trial,status,elapsed));
  state.trialResponse={status};
  const labels={correct:'已記為正確',wrong:'已記為錯誤',skip:'已手動跳過'};
  $('roundStatus').textContent=`${labels[status]}。時間到將自動換題。`;
  disableResponseControls();
  $('runningCorrect').textContent=`已記錄 ${state.records.length} 題`;
}
function pressGo(){
  if(state.page!=='play'||state.config.mode!=='go'||state.step!=='stimulus'||state.paused||state.trialResponse!==null)return;
  if(remainingTime()<=0){finishCurrentRound();return;}
  state.trialResponse={pressed:true,rt:Math.max(0,Math.round(state.config.seconds*1000-remainingTime()))};
  $('goPressBtn').disabled=true;
  $('roundStatus').textContent='已按下！請等待倒數結束，自動換下一題。';
}
function finishCurrentRound(){
  if(state.page!=='play'||state.step!=='stimulus'||state.paused)return;
  clearCurrentTimer();
  state.step='transition';
  const c=state.config,trial=state.trials[state.index];
  if(c.mode==='stroop'){
    if(state.trialResponse===null){
      state.records.push(stroopRecord(trial,'timeout',null));
    }
  }else{
    const pressed=Boolean(state.trialResponse?.pressed);
    const status=pressed?(trial.isGo?'hit':'falseAlarm'):(trial.isGo?'miss':'correctReject');
    state.records.push({index:state.index+1,team:currentTeam(),rule:'任一格有目標才按',stimulus:trial.stimuli.map(x=>x.label).join('、'),ink:'',
      congruent:'',status,clicked:pressed?'是':'否',rt:pressed?state.trialResponse.rt:null,
      actionMs:pressed?state.trialResponse.rt:null,target:trial.target.label,itemCount:trial.stimuli.length});
  }
  state.index++;
  showRound();
}
function summarize(records=state.records){
  const n=records.length;
  const count=(name)=>records.filter((r)=>r.status===name).length;
  if(state.config.mode==='stroop'){
    const correct=count('correct'),wrong=count('wrong'),skip=count('skip'),timeout=count('timeout');
    return {n,correct,wrong,skip,timeout,rate:n?correct/n:null};
  }
  const hit=count('hit'),miss=count('miss'),falseAlarm=count('falseAlarm'),correctReject=count('correctReject');
  const rts=records.filter((r)=>r.status==='hit'&&Number.isFinite(r.rt)).map((r)=>r.rt);
  return {n,hit,miss,falseAlarm,correctReject,rate:n?(hit+correctReject)/n:null,
    hitRate:hit+miss?hit/(hit+miss):null,falseAlarmRate:falseAlarm+correctReject?falseAlarm/(falseAlarm+correctReject):null,meanRt:mean(rts)};
}
function stat(label,value,detail){
  const elem=document.createElement('article');elem.className='stat-card';
  const a=document.createElement('span');a.textContent=label;
  const b=document.createElement('strong');b.textContent=String(value);
  const c=document.createElement('small');c.textContent=detail;
  elem.append(a,b,c);return elem;
}
function showResults(){
  clearCurrentTimer();state.step='finished';selectPage('result');
  $('resultTitle').textContent=state.records.length?'本次活動完成':'本次活動已結束';
  const c=state.config,s=summarize();
  $('resultSubtitle').textContent=`${c.mode==='stroop'?'Stroop 顏色干擾':'Go / No-Go 衝動控制'} · 每題 ${c.mode==='stroop'?c.stroopItems:c.goItems} 個刺激 · ${s.n} / ${c.rounds} 題 · ${c.groups==='teams'?'A／B 兩隊':'全體合作'}`;
  $('statsGrid').replaceChildren();
  if(c.mode==='stroop'){
    $('statsGrid').append(stat('整體正確率',formatPct(s.rate),'以已記錄題數計算'),stat('正確題數',s.correct,'帶領者手動判定'),stat('錯誤題數',s.wrong,'帶領者手動判定'),stat('逾時／跳過',s.timeout+s.skip,`${s.timeout} 題逾時、${s.skip} 題跳過`));
    $('interpretation').textContent='Stroop 須依序回答整題全部國字或字色，正確／錯誤由帶領者人工記錄；未在時限內記分列為逾時，不表示一定答錯。記錄按鈕的時間不是口語反應時間。比較活動結果需維持相同倒數秒數、規則與題數。';
  }else{
    $('statsGrid').append(stat('整體正確率',formatPct(s.rate),'命中 + 正確不按'),stat('目標命中率',formatPct(s.hitRate),`${s.hit} 次命中／${s.miss} 次漏按`),stat('非目標誤按率',formatPct(s.falseAlarmRate),`${s.falseAlarm} 次誤按／${s.correctReject} 次忍住`),stat('平均命中反應',s.meanRt===null?'—':`${s.meanRt} ms`,'只計正確按下，瀏覽器估計值'));
    $('interpretation').textContent='Go / No-Go 一題同時呈現指定數量的刺激，任一格含目標即為 Go 題，每題只接受一次按鍵，時間到自動分類為命中、誤按、漏按或正確不按。反應時間是本裝置瀏覽器的估計值，不適合診斷、跨設備或跨人比較。20 人團體操作結果不代表個別成員能力。';
  }
  const teams=$('teamResults');teams.replaceChildren();teams.classList.toggle('hidden',c.groups!=='teams');
  if(c.groups==='teams'){
    const head=document.createElement('strong');head.textContent='分隊紀錄（依每題交替輪流）';teams.append(head);
    ['A 隊','B 隊'].forEach((name)=>{
      const data=summarize(state.records.filter((r)=>r.team===name));
      const line=document.createElement('p');line.textContent=`${name}：已記錄 ${data.n} 題，正確率 ${formatPct(data.rate)}`;teams.append(line);
    });
  }
  $('exportBtn').disabled=!state.records.length;
}
function returnSetup(){clearCurrentTimer();state.step='ready';state.paused=false;selectPage('setup');}
function endEarly(){
  if(state.page!=='play')return;
  const wasPaused=state.paused;
  if(!wasPaused)pauseTimer();
  if(!window.confirm('要結束本次活動嗎？未完成的題目不會記分。')){if(!wasPaused)resumeTimer();return;}
  showResults();
}
function csvCell(value){
  // 防止試算表公式注入（本版目前沒有任何自由輸入欄位）。
  let s=value===null||value===undefined?'':String(value);
  if(/^[\s]*[=+@-]/.test(s))s="'"+s;
  return `"${s.replace(/"/g,'""')}"`;
}
function exportCsv(){
  if(!state.records.length)return;
  const c=state.config;
  const timestamp=state.sessionTime.toLocaleString('zh-TW',{hour12:false});
  const headers=['日期時間','活動','帶領方式','隊別','題號','本題規則','畫面刺激','字體顏色','字色一致','指定目標或正解','每題刺激數量','按下按鈕','結果','反應時間(毫秒)','每題倒數限制(秒)','按鍵／人工記分耗時(毫秒)','備註'];
  const labels={correct:'正確',wrong:'錯誤',skip:'跳過',hit:'命中',falseAlarm:'誤按',miss:'漏按',correctReject:'正確不按',timeout:'逾時未記錄'};
  const body=state.records.map((r)=>[timestamp,c.mode==='stroop'?'Stroop':'Go/No-Go',c.groups==='teams'?'兩隊交替':'全體合作',r.team,r.index,r.rule,r.stimulus,r.ink,r.congruent||'',r.target,r.itemCount,r.clicked,labels[r.status],r.rt,c.seconds,r.actionMs,'非標準化團體活動；非個別診斷數據']);
  const s=summarize();
  const summary=['總結',c.mode==='stroop'?'Stroop':'Go/No-Go',c.groups==='teams'?'兩隊交替':'全體合作','','','','','','','','','', `已記錄${s.n}題；正確率${formatPct(s.rate)}`,'','','','非標準化，請依情境解讀'];
  const content='\uFEFF'+[headers,...body,summary].map((row)=>row.map(csvCell).join(',')).join('\r\n');
  const file=new Blob([content],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(file);
  const a=document.createElement('a');a.href=url;a.download=`cognitive_group_${c.mode}_${state.sessionTime.toISOString().slice(0,10)}.csv`;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);
}
function keyHandler(event){
  if(state.page!=='play'||event.altKey||event.ctrlKey||event.metaKey||event.repeat)return;
  if(event.code==='KeyP'){
    event.preventDefault();togglePause();return;
  }
  if(state.paused||state.step!=='stimulus')return;
  if(state.config.mode==='stroop'){
    const choice={'Digit1':'correct','Digit2':'wrong','Digit3':'skip','Numpad1':'correct','Numpad2':'wrong','Numpad3':'skip'}[event.code];
    if(choice){event.preventDefault();recordStroop(choice);}
  }else if(event.code==='Space'){
    event.preventDefault();pressGo();
  }
}
function setupEvents(){
  $('modeStroop').addEventListener('click',()=>setMode('stroop'));
  $('modeGo').addEventListener('click',()=>setMode('go'));
  $('stimulusKind').addEventListener('change',()=>{updateTarget();markCustom();});
  for(const b of document.querySelectorAll('.preset-btn'))b.addEventListener('click',()=>applyPreset(Number(b.dataset.preset)));
  for(const el of document.querySelectorAll('.setting-panel select')){
    if(el.id!=='stimulusKind')el.addEventListener('change',markCustom);
  }
  $('startBtn').addEventListener('click',startSession);
  $('correctBtn').addEventListener('click',()=>recordStroop('correct'));
  $('wrongBtn').addEventListener('click',()=>recordStroop('wrong'));
  $('skipBtn').addEventListener('click',()=>recordStroop('skip'));
  $('goPressBtn').addEventListener('click',pressGo);
  $('pauseBtn').addEventListener('click',togglePause);
  $('endBtn').addEventListener('click',endEarly);
  $('againBtn').addEventListener('click',startSession);
  $('backBtn').addEventListener('click',returnSetup);
  $('exportBtn').addEventListener('click',exportCsv);
  $('fullscreenBtn').addEventListener('click',()=>{
    if(!document.fullscreenElement&&document.documentElement.requestFullscreen){document.documentElement.requestFullscreen().catch(()=>{});}
    else if(document.exitFullscreen){document.exitFullscreen().catch(()=>{});}
  });
  document.addEventListener('keydown',keyHandler);
  document.addEventListener('visibilitychange',()=>{
    // 瀏覽器背景分頁可能延遲排程；自動暫停可避免把分頁切換誤計為漏按、逾時。
    if(document.hidden&&state.page==='play'&&state.step==='stimulus'&&!state.paused)pauseTimer(true);
  });
}
setupEvents();setMode('stroop');applyPreset(2);
